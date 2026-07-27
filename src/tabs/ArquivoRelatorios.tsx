import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Spinner, StatCard, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import { gerarPDF } from "../lib/archive";
import { getMesLabel } from "../lib/dateHelpers";
import type { Restaurant, ShowToast, ArquivoRelatorioSemanal, RelatorioDiario } from "../types";

interface MesGroup {
  mes_key: string;
  mes_label: string;
  semanas: ArquivoRelatorioSemanal[];
  total_vendas: number;
  total_pedidos: number;
}

export function ArquivoRelatoriosTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [arquivos, setArquivos] = useState<MesGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedMes, setExpandedMes] = useState<string | null>(null);
  const [expandedSemana, setExpandedSemana] = useState<number | null>(null);
  const [viewingRelatorio, setViewingRelatorio] = useState<RelatorioDiario | null>(null);

  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      const a = await sbFetch<ArquivoRelatorioSemanal[]>(`arquivo_relatorios_semanal?restaurant_id=eq.${restaurant.id}&select=*&order=semana_inicio.desc`);
      const porMes: Record<string, MesGroup> = {};
      for (const semana of (a || [])) {
        const mesKey = semana.semana_inicio.slice(0, 7);
        if (!porMes[mesKey]) porMes[mesKey] = { mes_key: mesKey, mes_label: getMesLabel(semana.semana_inicio), semanas: [], total_vendas: 0, total_pedidos: 0 };
        porMes[mesKey].semanas.push(semana);
        porMes[mesKey].total_vendas += Number(semana.total_vendas || 0);
        porMes[mesKey].total_pedidos += Number(semana.total_pedidos || 0);
      }
      const meses: MesGroup[] = Object.values(porMes)
        .map(m => ({ ...m, semanas: m.semanas.sort((a, b) => b.semana_inicio.localeCompare(a.semana_inicio)) }))
        .sort((a, b) => b.mes_key.localeCompare(a.mes_key));
      setArquivos(meses);
    }
    catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);

  useEffect(() => { load(); }, [load]);

  const formatDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-PT", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
  const formatDateShort = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "2-digit" });

  if (viewingRelatorio) {
    const r = viewingRelatorio;
    return (
      <div style={{ animation: "fadeIn .3s ease" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <Btn variant="ghost" size="sm" icon="chevron" onClick={() => setViewingRelatorio(null)} style={{ transform: "rotate(90deg)" }}>Voltar</Btn>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.textMain, textTransform: "capitalize" }}>{formatDate(r.data_relatorio)}</h2>
          <div style={{ marginLeft: "auto" }}><Btn variant="primary" icon="download" onClick={() => gerarPDF(r, restaurant.nome, formatDate(r.data_relatorio))}>Baixar PDF</Btn></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 24 }}>
          <StatCard icon="clip" label="Total Pedidos" value={r.total_pedidos} color={C.gold} />
          <StatCard icon="money" label="Receita" value={`${Number(r.total_vendas).toFixed(0)} Kz`} color={C.success} />
          <StatCard icon="food" label="Ticket Médio" value={`${(r.pedidos || []).length > 0 ? (Number(r.total_vendas) / (r.pedidos || []).length).toFixed(0) : 0} Kz`} color={C.blue} />
        </div>
        <Card style={{ padding: 24 }}>
          <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 700, color: C.textMain }}>Pedidos do dia</h3>
          {(r.pedidos || []).length === 0 ? <p style={{ color: C.textSub, textAlign: "center", padding: 20 }}>Sem pedidos</p> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {(r.pedidos || []).map((p, pi) => (
                <div key={pi} style={{ background: C.surface2, borderRadius: 12, overflow: "hidden" }}>
                  <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.border}` }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 700, color: C.textMain }}>{p.customer_name || "Cliente"}</p>
                      <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>Mesa {p.table_number} · {new Date(p.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>
                      {p.observacoes && <p style={{ margin: "2px 0 0", fontSize: 11, color: C.blue }}>📝 {p.observacoes}</p>}
                    </div>
                    <span style={{ fontWeight: 800, color: C.gold }}>{Number(p.total || 0).toFixed(0)} Kz</span>
                  </div>
                  {(p.itens || []).map((item, ii) => (
                    <div key={ii} style={{ padding: "6px 16px", display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.border}20` }}>
                      <span style={{ fontSize: 12, color: C.textSub }}>{item.quantity}× {item.item_name}</span>
                      <span style={{ fontSize: 12, color: C.textMain, fontWeight: 600 }}>{Number(item.subtotal).toFixed(0)} Kz</span>
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 18px", background: `linear-gradient(135deg, ${C.gold}20, ${C.orange}10)`, borderRadius: 12, border: `1px solid ${C.gold}30` }}>
                <span style={{ fontWeight: 800, color: C.textMain }}>TOTAL</span>
                <span style={{ fontWeight: 900, color: C.gold, fontSize: 18 }}>{Number(r.total_vendas).toFixed(0)} Kz</span>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Arquivo de Relatórios" subtitle="Relatórios arquivados por mês → semana" restaurant={restaurant} />
      {loading ? <Spinner /> : arquivos.length === 0 ? (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <Icon name="folder" size={40} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 12, fontWeight: 600 }}>Nenhum arquivo ainda</p>
          <p style={{ color: C.textMuted, fontSize: 13, marginTop: 6 }}>Os relatórios são arquivados automaticamente no fim do dia</p>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {arquivos.map(mes => (
            <Card key={mes.mes_key} style={{ overflow: "hidden", border: `1px solid ${C.gold}30` }}>
              <div style={{ padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", background: expandedMes === mes.mes_key ? C.surface2 : "transparent" }} onClick={() => setExpandedMes(expandedMes === mes.mes_key ? null : mes.mes_key)}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: C.gold + "20", border: `1px solid ${C.gold}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon name={expandedMes === mes.mes_key ? "folderOpen" : "folder"} size={20} color={C.gold} />
                  </div>
                  <div>
                    <p style={{ margin: "0 0 4px", fontWeight: 800, color: C.textMain, fontSize: 16, textTransform: "capitalize" }}>{mes.mes_label}</p>
                    <div style={{ display: "flex", gap: 14 }}>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.gold, fontWeight: 700 }}>{mes.total_pedidos}</span> pedidos</span>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.blue, fontWeight: 700 }}>{mes.semanas.length}</span> semana(s)</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <p style={{ margin: 0, fontSize: 20, fontWeight: 900, color: C.gold }}>{mes.total_vendas.toFixed(0)} Kz</p>
                  <div style={{ color: C.textSub, transition: "transform .2s", transform: expandedMes === mes.mes_key ? "rotate(180deg)" : "rotate(0)" }}><Icon name="chevron" size={18} color={C.textSub} /></div>
                </div>
              </div>
              {expandedMes === mes.mes_key && (
                <div style={{ borderTop: `1px solid ${C.border}`, padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
                  {mes.semanas.map(a => (
            <Card key={a.id} style={{ overflow: "hidden" }}>
              <div style={{ padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", background: expandedSemana === a.id ? C.surface2 : "transparent" }} onClick={() => setExpandedSemana(expandedSemana === a.id ? null : a.id)}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: C.blue + "20", border: `1px solid ${C.blue}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon name={expandedSemana === a.id ? "folderOpen" : "folder"} size={20} color={C.blue} />
                  </div>
                  <div>
                    <p style={{ margin: "0 0 4px", fontWeight: 800, color: C.textMain, fontSize: 15 }}>{a.semana_label}</p>
                    <div style={{ display: "flex", gap: 14 }}>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.gold, fontWeight: 700 }}>{a.total_pedidos}</span> pedidos</span>
                      <span style={{ fontSize: 13, color: C.textSub }}>Total: <span style={{ color: C.success, fontWeight: 700 }}>{Number(a.total_vendas).toFixed(0)} Kz</span></span>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.blue, fontWeight: 700 }}>{(a.relatorios || []).length}</span> dia(s)</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <p style={{ margin: 0, fontSize: 20, fontWeight: 900, color: C.gold }}>{Number(a.total_vendas).toFixed(0)} Kz</p>
                  <Btn variant="dark" size="sm" icon="download" onClick={e => { e.stopPropagation(); gerarPDF({ ...a, pedidos: (a.relatorios || []).flatMap(r => r.pedidos || []) }, restaurant.nome, a.semana_label); }}>PDF Semana</Btn>
                  <div style={{ color: C.textSub, transition: "transform .2s", transform: expandedSemana === a.id ? "rotate(180deg)" : "rotate(0)" }}><Icon name="chevron" size={18} color={C.textSub} /></div>
                </div>
              </div>
              {expandedSemana === a.id && (
                <div style={{ borderTop: `1px solid ${C.border}`, padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8, animation: "fadeIn .2s ease" }}>
                  {(a.relatorios || []).length === 0 ? <p style={{ color: C.textMuted, fontSize: 13, padding: "8px 0" }}>Sem relatórios nesta semana</p> : (
                    <>
                      {(a.relatorios || []).map((r, i) => (
                        <div key={i} style={{ background: C.surface2, borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ width: 36, height: 36, borderRadius: 9, background: C.gold + "20", border: `1px solid ${C.gold}30`, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="calendar" size={16} color={C.gold} /></div>
                            <div>
                              <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 14, textTransform: "capitalize" }}>{formatDateShort(r.data_relatorio)}</p>
                              <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>{r.total_pedidos} pedidos · {Number(r.total_vendas).toFixed(0)} Kz</p>
                            </div>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontWeight: 800, color: C.gold, fontSize: 15 }}>{Number(r.total_vendas).toFixed(0)} Kz</span>
                            <Btn variant="blue" size="sm" icon="eye" onClick={() => setViewingRelatorio(r)}>Ver</Btn>
                            <Btn variant="dark" size="sm" icon="download" onClick={() => gerarPDF(r, restaurant.nome, formatDate(r.data_relatorio))}>PDF</Btn>
                          </div>
                        </div>
                      ))}
                      <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", background: C.blue + "15", borderRadius: 10, border: `1px solid ${C.blue}30`, marginTop: 4 }}>
                        <span style={{ fontWeight: 800, color: C.textMain }}>Total da semana</span>
                        <span style={{ fontWeight: 900, color: C.gold, fontSize: 16 }}>{Number(a.total_vendas).toFixed(0)} Kz</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </Card>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
