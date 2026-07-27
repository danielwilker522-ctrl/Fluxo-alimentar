import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Spinner, StatCard, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import { gerarPDF } from "../lib/archive";
import type { Restaurant, ShowToast, RelatorioDiario } from "../types";

export function RelatoriosTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [relatorios, setRelatorios] = useState<RelatorioDiario[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState<RelatorioDiario | null>(null);

  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      // Mostrar apenas relatórios de hoje (os anteriores já estão arquivados)
      const r = await sbFetch<RelatorioDiario[]>(`relatorios_diarios?restaurant_id=eq.${restaurant.id}&select=*&order=data_relatorio.desc`);
      setRelatorios(r || []);
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);

  useEffect(() => { load(); }, [load]);

  const gerarManual = async () => {
    try {
      // Gerar relatório de hoje
      const hoje = new Date().toISOString().split("T")[0];
      const pedidosHoje = await sbFetch<import("../types").Order[]>(`orders?restaurant_id=eq.${restaurant.id}&created_at=gte.${hoje}T00:00:00&status=eq.completed&select=*`);
      if (!pedidosHoje || pedidosHoje.length === 0) { showToast("Sem pedidos concluídos hoje", "error"); return; }
      const existente = await sbFetch<{ id: number }[]>(`relatorios_diarios?restaurant_id=eq.${restaurant.id}&data_relatorio=eq.${hoje}&select=id&limit=1`);
      if (existente && existente.length > 0) { showToast("Relatório de hoje já existe!"); load(); return; }
      const pedidosComItens = await Promise.all(pedidosHoje.map(async p => { const itens = await sbFetch(`orders_itens?order_id=eq.${p.id}&select=*`); return { ...p, itens: itens || [] }; }));
      const totalVendas = pedidosHoje.reduce((s, p) => s + Number(p.total || 0), 0);
      await sbFetch("relatorios_diarios", { method: "POST", body: JSON.stringify({ restaurant_id: restaurant.id, data_relatorio: hoje, total_pedidos: pedidosHoje.length, total_vendas: totalVendas, pedidos: pedidosComItens, arquivado: false }) });
      showToast("Relatório gerado!"); load();
    } catch (e) { showToast((e as Error).message, "error"); }
  };

  const formatDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-PT", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  if (viewing) {
    const r = viewing;
    return (
      <div style={{ animation: "fadeIn .3s ease" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Btn variant="ghost" size="sm" icon="chevron" onClick={() => setViewing(null)} style={{ transform: "rotate(90deg)" }}>Voltar</Btn>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.textMain, textTransform: "capitalize" }}>{formatDate(r.data_relatorio)}</h2>
          <div style={{ marginLeft: "auto" }}><Btn variant="primary" icon="download" onClick={() => gerarPDF(r, restaurant.nome, formatDate(r.data_relatorio))}>Baixar PDF</Btn></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 24 }}>
          <StatCard icon="clip" label="Total Pedidos" value={r.total_pedidos} color={C.gold} />
          <StatCard icon="money" label="Receita Total" value={`${Number(r.total_vendas).toFixed(0)} Kz`} color={C.success} />
          <StatCard icon="food" label="Ticket Médio" value={`${(r.pedidos || []).length > 0 ? (Number(r.total_vendas) / (r.pedidos || []).length).toFixed(0) : 0} Kz`} color={C.blue} />
        </div>
        <Card style={{ padding: 24 }}>
          <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 700, color: C.textMain }}>Detalhe dos Pedidos</h3>
          {(r.pedidos || []).length === 0 ? <p style={{ color: C.textSub, textAlign: "center", padding: 20 }}>Sem pedidos</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {(r.pedidos || []).map((p, pi) => (
                <div key={pi} style={{ background: C.surface2, borderRadius: 12, overflow: "hidden" }}>
                  <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${C.border}` }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 700, color: C.textMain }}>{p.customer_name || "Cliente"}</p>
                      <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>Mesa {p.table_number} · {new Date(p.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>
                      {p.observacoes && <p style={{ margin: "2px 0 0", fontSize: 11, color: C.blue }}>📝 {p.observacoes}</p>}
                    </div>
                    <span style={{ fontWeight: 800, color: C.gold, fontSize: 16 }}>{Number(p.total || 0).toFixed(0)} Kz</span>
                  </div>
                  {(p.itens || []).map((item, ii) => (
                    <div key={ii} style={{ padding: "8px 16px", display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.border}20` }}>
                      <span style={{ fontSize: 13, color: C.textSub }}>{item.quantity}× {item.item_name}</span>
                      <span style={{ fontSize: 13, color: C.textMain, fontWeight: 600 }}>{Number(item.subtotal).toFixed(0)} Kz</span>
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "16px 20px", background: `linear-gradient(135deg, ${C.gold}20, ${C.orange}10)`, borderRadius: 12, border: `1px solid ${C.gold}30` }}>
                <span style={{ fontWeight: 800, color: C.textMain, fontSize: 16 }}>TOTAL DO DIA</span>
                <span style={{ fontWeight: 900, color: C.gold, fontSize: 20 }}>{Number(r.total_vendas).toFixed(0)} Kz</span>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Relatórios" subtitle="Relatórios do dia atual — os anteriores estão em Arquivo" restaurant={restaurant} />
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 18 }}>
        <Btn variant="outline" icon="report" onClick={gerarManual}>Gerar relatório de hoje</Btn>
      </div>
      {loading ? <Spinner /> : relatorios.length === 0 ? (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <Icon name="report" size={40} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 12, fontWeight: 600 }}>Nenhum relatório hoje</p>
          <p style={{ color: C.textMuted, fontSize: 13, marginTop: 6 }}>Os relatórios dos dias anteriores estão em Arquivo Relatórios</p>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {relatorios.map(r => (
            <Card key={r.id}>
              <div style={{ padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <p style={{ margin: "0 0 4px", fontWeight: 800, color: C.textMain, fontSize: 15, textTransform: "capitalize" }}>{formatDate(r.data_relatorio)}</p>
                  <div style={{ display: "flex", gap: 16 }}>
                    <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.gold, fontWeight: 700 }}>{r.total_pedidos}</span> pedidos</span>
                    <span style={{ fontSize: 13, color: C.textSub }}>Total: <span style={{ color: C.success, fontWeight: 700 }}>{Number(r.total_vendas).toFixed(0)} Kz</span></span>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <p style={{ margin: 0, fontSize: 20, fontWeight: 900, color: C.gold }}>{Number(r.total_vendas).toFixed(0)} Kz</p>
                  <Btn variant="blue" size="sm" icon="eye" onClick={() => setViewing(r)}>Ver</Btn>
                  <Btn variant="dark" size="sm" icon="download" onClick={() => gerarPDF(r, restaurant.nome, formatDate(r.data_relatorio))}>PDF</Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

