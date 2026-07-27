import { sbFetch } from "./supabase";
import { getFimDia, getInicioSemana, getFimSemana, getSemanaLabel, getDiaLabel } from "./dateHelpers";
import type { Order, RelatorioDiario } from "../types";

export async function executarArquivoAutomatico(restaurantId: number): Promise<void> {
  const hoje = new Date().toISOString().split("T")[0];
  const limite24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const inicioDia = getFimDia();

  try {
    // ── 1. Arquivar PEDIDOS com mais de 24h ────────────────────────────────
    const pedidosAntigos = await sbFetch<Order[]>(`orders?restaurant_id=eq.${restaurantId}&created_at=lt.${limite24h}&select=*`);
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

export function gerarPDF(dadosPDF: PdfData, restaurantNome: string, titulo: string): void {
  const pedidos = dadosPDF.pedidos || [];
  const linhasPedidos = pedidos.map((p) => {
    const itens = (p.itens || []).map(item => `<tr><td style="padding:6px 12px;color:#6b7280;font-size:13px">${item.quantity}× ${item.item_name}</td><td style="padding:6px 12px;text-align:right;font-size:13px">${Number(item.subtotal).toFixed(0)} Kz</td></tr>`).join("");
    return `<div style="margin-bottom:16px;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden"><div style="background:#f9fafb;padding:12px 16px;display:flex;justify-content:space-between"><div><strong>${p.customer_name || "Cliente"}</strong><span style="color:#6b7280;margin-left:12px;font-size:13px">Mesa ${p.table_number} · ${p.payment_method === "cash" ? "Cash" : "Cartão"}</span>${p.observacoes ? `<div style="color:#3B82F6;font-size:12px;margin-top:2px">📝 ${p.observacoes}</div>` : ""}</div><strong style="color:#D4AF37">${Number(p.total || 0).toFixed(0)} Kz</strong></div><table style="width:100%;border-collapse:collapse">${itens}</table></div>`;
  }).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${titulo}</title><style>body{font-family:'Inter',Arial,sans-serif;background:#fff;color:#111827;margin:0;padding:32px}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:32px;padding-bottom:20px;border-bottom:2px solid #D4AF37}.logo{font-size:24px;font-weight:900}.logo span{color:#D4AF37}.total-box{background:linear-gradient(135deg,#D4AF37,#FF8A00);border-radius:12px;padding:16px 24px;color:#0B0D12;display:flex;justify-content:space-between;align-items:center;margin-top:16px}.footer{margin-top:32px;padding-top:20px;border-top:1px solid #e5e7eb;display:flex;justify-content:space-between;color:#9ca3af;font-size:12px}</style></head><body>
  <div class="header"><div><div class="logo">Food<span>Flow</span></div><div style="color:#6b7280;font-size:14px">${restaurantNome}</div></div><div style="text-align:right"><div style="font-weight:700">${titulo}</div></div></div>
  ${pedidos.length > 0 ? linhasPedidos : '<p style="color:#9ca3af;text-align:center;padding:40px">Sem pedidos neste período</p>'}
  <div class="total-box"><span style="font-weight:800;font-size:16px">TOTAL</span><span style="font-weight:900;font-size:22px">${Number(dadosPDF.total_vendas || 0).toFixed(0)} Kz</span></div>
  <div class="footer"><span>Gerado por FoodFlow · ${new Date().toLocaleString("pt-PT")}</span><span>${restaurantNome}</span></div>
  </body></html>`;
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(html); win.document.close(); win.focus();
  setTimeout(() => win.print(), 800);
}
