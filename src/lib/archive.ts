import jsPDF from "jspdf";
import { sbFetch } from "./supabase";
import { getFimDia, getInicioSemana, getFimSemana, getSemanaLabel, getDiaLabel } from "./dateHelpers";
import type { Order, RelatorioDiario } from "../types";

export async function executarArquivoAutomatico(restaurantId: number): Promise<void> {
  const hoje = new Date().toISOString().split("T")[0];
  const limite24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const inicioDia = getFimDia();

  try {
    // Pedidos que pertencem a uma conta ainda aberta nunca são arquivados,
    // para a conta não "perder" pedidos do resumo antes de ser fechada.
    const comandasAbertas = await sbFetch<{ id: number }[]>(`comandas?restaurant_id=eq.${restaurantId}&status=eq.aberta&select=id`);
    const idsComandasAbertas = new Set((comandasAbertas || []).map(c => c.id));

    // ── 1. Arquivar PEDIDOS com mais de 24h ────────────────────────────────
    const pedidosAntigosBruto = await sbFetch<Order[]>(`orders?restaurant_id=eq.${restaurantId}&created_at=lt.${limite24h}&select=*`);
    const pedidosAntigos = (pedidosAntigosBruto || []).filter(p => !p.comanda_id || !idsComandasAbertas.has(p.comanda_id));
    if (pedidosAntigos && pedidosAntigos.length > 0) {
      const porDia: Record<string, Order[]> = {};
      for (const p of pedidosAntigos) {
        const dia = p.created_at.split("T")[0];
        if (!porDia[dia]) porDia[dia] = [];
        porDia[dia].push(p);
      }
      for (const [dia, pedidos] of Object.entries(porDia)) {
        const existente = await sbFetch<{ id: number }[]>(`arquivo_pedidos_diario?restaurant_id=eq.${restaurantId}&data_arquivo=eq.${dia}&select=id&limit=1`);
        if (!existente || existente.length === 0) {
          const pedidosComItens = await Promise.all(pedidos.map(async p => {
            const itens = await sbFetch(`orders_itens?order_id=eq.${p.id}&select=*`);
            return { ...p, itens: itens || [] };
          }));
          const totalVendas = pedidos.filter(p => p.status === "completed").reduce((s, p) => s + Number(p.total || 0), 0);
          const inicioSemana = getInicioSemana(new Date(dia));
          const fimSemana = getFimSemana(inicioSemana);
          await sbFetch("arquivo_pedidos_diario", {
            method: "POST",
            body: JSON.stringify({ restaurant_id: restaurantId, data_arquivo: dia, semana_inicio: inicioSemana, semana_label: getSemanaLabel(inicioSemana, fimSemana), dia_label: getDiaLabel(dia), total_pedidos: pedidos.length, total_vendas: totalVendas, pedidos: pedidosComItens }),
          });
        }
        // Apagar pedidos da tabela principal
        for (const p of pedidos) {
          try { await sbFetch(`orders_itens?order_id=eq.${p.id}`, { method: "DELETE" }); } catch { /* ignore */ }
          try { await sbFetch(`orders?id=eq.${p.id}`, { method: "DELETE" }); } catch { /* ignore */ }
        }
      }
    }

    // ── 2. Arquivar RELATÓRIOS do dia anterior e apagá-los ─────────────────
    const relatoriosNaoArquivados = await sbFetch<RelatorioDiario[]>(`relatorios_diarios?restaurant_id=eq.${restaurantId}&data_relatorio=lt.${hoje}&arquivado=eq.false&select=*`);
    if (relatoriosNaoArquivados && relatoriosNaoArquivados.length > 0) {
      // Agrupar por semana
      const porSemana: Record<string, RelatorioDiario[]> = {};
      for (const r of relatoriosNaoArquivados) {
        const inicioSemana = getInicioSemana(new Date(r.data_relatorio));
        if (!porSemana[inicioSemana]) porSemana[inicioSemana] = [];
        porSemana[inicioSemana].push(r);
      }
      for (const [inicioSemana, relatorios] of Object.entries(porSemana)) {
        const fimSemana = getFimSemana(inicioSemana);
        const semanaLabel = getSemanaLabel(inicioSemana, fimSemana);
        const totalVendas = relatorios.reduce((s, r) => s + Number(r.total_vendas || 0), 0);
        const totalPedidos = relatorios.reduce((s, r) => s + Number(r.total_pedidos || 0), 0);
        // Verificar se já existe arquivo semanal
        const existeSemanal = await sbFetch<{ id: number }[]>(`arquivo_relatorios_semanal?restaurant_id=eq.${restaurantId}&semana_inicio=eq.${inicioSemana}&select=id&limit=1`);
        if (existeSemanal && existeSemanal.length > 0) {
          // Atualizar arquivo semanal existente com os novos relatórios
          const arquivoExistente = await sbFetch<{ id: number; relatorios?: RelatorioDiario[] }[]>(`arquivo_relatorios_semanal?restaurant_id=eq.${restaurantId}&semana_inicio=eq.${inicioSemana}&select=*&limit=1`);
          if (arquivoExistente?.[0]) {
            const relatoriosExistentes = arquivoExistente[0].relatorios || [];
            const novosRelatorios = [...relatoriosExistentes, ...relatorios];
            const novoTotal = novosRelatorios.reduce((s, r) => s + Number(r.total_vendas || 0), 0);
            const novosPedidos = novosRelatorios.reduce((s, r) => s + Number(r.total_pedidos || 0), 0);
            await sbFetch(`arquivo_relatorios_semanal?id=eq.${arquivoExistente[0].id}`, { method: "PATCH", body: JSON.stringify({ relatorios: novosRelatorios, total_vendas: novoTotal, total_pedidos: novosPedidos }) });
          }
        } else {
          // Criar novo arquivo semanal
          await sbFetch("arquivo_relatorios_semanal", {
            method: "POST",
            body: JSON.stringify({ restaurant_id: restaurantId, semana_inicio: inicioSemana, semana_fim: fimSemana, semana_label: semanaLabel, total_pedidos: totalPedidos, total_vendas: totalVendas, relatorios }),
          });
        }
        // Marcar relatórios como arquivados e apagar da tabela principal
        for (const r of relatorios) {
          try { await sbFetch(`relatorios_diarios?id=eq.${r.id}`, { method: "DELETE" }); } catch { /* ignore */ }
        }
      }
    }

    // ── 3. Apagar chamadas do dia anterior (às 00:00) ──────────────────────
    await sbFetch(`chamadas_garcom?restaurant_id=eq.${restaurantId}&created_at=lt.${inicioDia}`, { method: "DELETE" });

  } catch (e) { console.error("Erro arquivo automático:", e); }
}

interface PdfData {
  pedidos?: Order[];
  total_vendas?: number;
}

const GOLD: [number, number, number] = [212, 175, 55];
const DARK: [number, number, number] = [17, 24, 39];
const GRAY: [number, number, number] = [107, 114, 128];
const LIGHT: [number, number, number] = [249, 250, 251];

export function gerarPDF(dadosPDF: PdfData, restaurantNome: string, titulo: string): void {
  const pedidos = dadosPDF.pedidos || [];
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 50) {
      doc.addPage();
      y = 50;
    }
  };

  // ── Cabeçalho ────────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...DARK);
  doc.text("Food", marginX, y);
  const foodWidth = doc.getTextWidth("Food");
  doc.setTextColor(...GOLD);
  doc.text("Flow", marginX + foodWidth, y);

  doc.setFontSize(10);
  doc.setTextColor(...GRAY);
  doc.setFont("helvetica", "normal");
  doc.text(restaurantNome, marginX, y + 16);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...DARK);
  doc.text(titulo, pageWidth - marginX, y, { align: "right" });

  y += 26;
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(1.5);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 26;

  // ── Lista de pedidos ─────────────────────────────────────────────────────
  if (pedidos.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...GRAY);
    doc.text("Sem pedidos neste período", pageWidth / 2, y + 20, { align: "center" });
    y += 50;
  } else {
    for (const p of pedidos) {
      const itens = p.itens || [];
      const boxHeight = 34 + itens.length * 14 + (p.observacoes ? 14 : 0);
      ensureSpace(boxHeight + 10);

      doc.setFillColor(...LIGHT);
      doc.roundedRect(marginX, y, pageWidth - marginX * 2, boxHeight, 4, 4, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...DARK);
      doc.text(p.customer_name || "Cliente", marginX + 12, y + 18);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      const meta = `Mesa ${p.table_number} · ${p.payment_method === "cash" ? "Cash" : "Cartão"}`;
      doc.text(meta, marginX + 12 + doc.getTextWidth(p.customer_name || "Cliente") + 10, y + 18);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(...GOLD);
      doc.text(`${Number(p.total || 0).toFixed(0)} Kz`, pageWidth - marginX - 12, y + 18, { align: "right" });

      let iy = y + 34;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...GRAY);
      for (const item of itens) {
        doc.text(`${item.quantity}× ${item.item_name}`, marginX + 16, iy);
        if (item.subtotal != null) doc.text(`${Number(item.subtotal).toFixed(0)} Kz`, pageWidth - marginX - 12, iy, { align: "right" });
        iy += 14;
      }
      if (p.observacoes) {
        doc.setTextColor(59, 130, 246);
        doc.text(`Obs: ${p.observacoes}`, marginX + 16, iy);
      }

      y += boxHeight + 10;
    }
  }

  // ── Total ────────────────────────────────────────────────────────────────
  ensureSpace(50);
  doc.setFillColor(...GOLD);
  doc.roundedRect(marginX, y, pageWidth - marginX * 2, 40, 6, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...DARK);
  doc.text("TOTAL", marginX + 14, y + 25);
  doc.setFontSize(16);
  doc.text(`${Number(dadosPDF.total_vendas || 0).toFixed(0)} Kz`, pageWidth - marginX - 14, y + 26, { align: "right" });

  // ── Rodapé em todas as páginas ───────────────────────────────────────────
  const pageCount = doc.internal.pages.length - 1;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    doc.text(`Gerado por FoodFlow · ${new Date().toLocaleString("pt-PT")}`, marginX, doc.internal.pageSize.getHeight() - 24);
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - marginX, doc.internal.pageSize.getHeight() - 24, { align: "right" });
  }

  const nomeFicheiro = `${titulo.replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`;
  doc.save(nomeFicheiro);
}
