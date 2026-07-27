import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import { gerarPDF } from "../lib/archive";
import { getMesLabel } from "../lib/dateHelpers";
import type { Restaurant, ShowToast, ArquivoPedidoDiario, OrderStatus } from "../types";

interface SemanaGroup {
  semana_label: string;
  semana_inicio: string;
  dias: ArquivoPedidoDiario[];
  total_vendas: number;
  total_pedidos: number;
}

interface MesGroup {
  mes_key: string;
  mes_label: string;
  semanas: SemanaGroup[];
  total_vendas: number;
  total_pedidos: number;
  total_dias: number;
}

export function ArquivoPedidosTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [arquivos, setArquivos] = useState<MesGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedMes, setExpandedMes] = useState<string | null>(null);
  const [expandedSemana, setExpandedSemana] = useState<string | null>(null);
  const [expandedDia, setExpandedDia] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      const a = await sbFetch<ArquivoPedidoDiario[]>(`arquivo_pedidos_diario?restaurant_id=eq.${restaurant.id}&select=*&order=data_arquivo.desc`);
      const porMes: Record<string, MesGroup> = {};
      for (const d of (a || [])) {
        const mesKey = d.data_arquivo.slice(0, 7);
        if (!porMes[mesKey]) porMes[mesKey] = { mes_key: mesKey, mes_label: getMesLabel(d.data_arquivo), semanas: {} as unknown as SemanaGroup[], total_vendas: 0, total_pedidos: 0, total_dias: 0 };
        const mes = porMes[mesKey];
        mes.total_vendas += Number(d.total_vendas || 0);
        mes.total_pedidos += d.total_pedidos || 0;
        mes.total_dias += 1;
        const semKey = d.semana_inicio;
        const semanasMap = mes.semanas as unknown as Record<string, SemanaGroup>;
        if (!semanasMap[semKey]) semanasMap[semKey] = { semana_label: d.semana_label, semana_inicio: d.semana_inicio, dias: [], total_vendas: 0, total_pedidos: 0 };
        semanasMap[semKey].dias.push(d);
        semanasMap[semKey].total_vendas += Number(d.total_vendas || 0);
        semanasMap[semKey].total_pedidos += d.total_pedidos || 0;
      }
      const meses: MesGroup[] = Object.values(porMes)
        .map(m => ({ ...m, semanas: Object.values(m.semanas as unknown as Record<string, SemanaGroup>).sort((a, b) => b.semana_inicio.localeCompare(a.semana_inicio)) }))
        .sort((a, b) => b.mes_key.localeCompare(a.mes_key));
      setArquivos(meses);
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);

  useEffect(() => { load(); }, [load]);

  const sColor = (s: OrderStatus) => s === "completed" ? C.success : s === "pending" ? C.orange : s === "cancelled" ? C.danger : C.blue;
  const sLabel = (s: OrderStatus) => s === "completed" ? "Concluído" : s === "pending" ? "Pendente" : s === "cancelled" ? "Cancelado" : "Em preparação";

  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Arquivo de Pedidos" subtitle="Pedidos organizados por mês → semana → dia" restaurant={restaurant} />
      {loading ? <Spinner /> : arquivos.length === 0 ? (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <Icon name="folder" size={40} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 12, fontWeight: 600 }}>Nenhum arquivo ainda</p>
          <p style={{ color: C.textMuted, fontSize: 13, marginTop: 6 }}>Os pedidos são arquivados automaticamente após 24 horas</p>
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
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.purple, fontWeight: 700 }}>{mes.semanas.length}</span> semana(s)</span>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.blue, fontWeight: 700 }}>{mes.total_dias}</span> dia(s)</span>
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
                  {mes.semanas.map(semana => (
            <Card key={semana.semana_inicio} style={{ overflow: "hidden" }}>
              <div style={{ padding: "18px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", background: expandedSemana === semana.semana_inicio ? C.surface2 : "transparent" }} onClick={() => setExpandedSemana(expandedSemana === semana.semana_inicio ? null : semana.semana_inicio)}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: C.purple + "20", border: `1px solid ${C.purple}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Icon name={expandedSemana === semana.semana_inicio ? "folderOpen" : "folder"} size={20} color={C.purple} />
                  </div>
                  <div>
                    <p style={{ margin: "0 0 4px", fontWeight: 800, color: C.textMain, fontSize: 15 }}>{semana.semana_label}</p>
                    <div style={{ display: "flex", gap: 14 }}>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.gold, fontWeight: 700 }}>{semana.total_pedidos}</span> pedidos</span>
                      <span style={{ fontSize: 13, color: C.textSub }}>Total: <span style={{ color: C.success, fontWeight: 700 }}>{semana.total_vendas.toFixed(0)} Kz</span></span>
                      <span style={{ fontSize: 13, color: C.textSub }}><span style={{ color: C.purple, fontWeight: 700 }}>{semana.dias.length}</span> dia(s)</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <p style={{ margin: 0, fontSize: 20, fontWeight: 900, color: C.gold }}>{semana.total_vendas.toFixed(0)} Kz</p>
                  <div style={{ color: C.textSub, transition: "transform .2s", transform: expandedSemana === semana.semana_inicio ? "rotate(180deg)" : "rotate(0)" }}><Icon name="chevron" size={18} color={C.textSub} /></div>
                </div>
              </div>
              {expandedSemana === semana.semana_inicio && (
                <div style={{ borderTop: `1px solid ${C.border}`, padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8, animation: "fadeIn .2s ease" }}>
                  {semana.dias.map(dia => (
                    <div key={dia.data_arquivo} style={{ background: C.surface2, borderRadius: 12, overflow: "hidden" }}>
                      <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setExpandedDia(expandedDia === dia.data_arquivo ? null : dia.data_arquivo)}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 9, background: C.blue + "20", border: `1px solid ${C.blue}30`, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="calendar" size={16} color={C.blue} /></div>
                          <div>
                            <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 14, textTransform: "capitalize" }}>{dia.dia_label}</p>
                            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>{dia.total_pedidos} pedidos · {Number(dia.total_vendas).toFixed(0)} Kz</p>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Btn variant="dark" size="sm" icon="download" onClick={e => { e.stopPropagation(); gerarPDF(dia, restaurant.nome, dia.dia_label); }}>PDF</Btn>
                          <div style={{ color: C.textSub, transition: "transform .2s", transform: expandedDia === dia.data_arquivo ? "rotate(180deg)" : "rotate(0)" }}><Icon name="chevron" size={15} color={C.textSub} /></div>
                        </div>
                      </div>
                      {expandedDia === dia.data_arquivo && (
                        <div style={{ borderTop: `1px solid ${C.border}30`, padding: "10px 14px", display: "flex", flexDirection: "column", gap: 8, animation: "fadeIn .2s ease" }}>
                          {(dia.pedidos || []).map((p, i) => (
                            <div key={i} style={{ background: C.surface, borderRadius: 10, overflow: "hidden" }}>
                              <div style={{ padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 13 }}>{p.customer_name || "Cliente"}</p>
                                    <Badge color={sColor(p.status)}>{sLabel(p.status)}</Badge>
                                  </div>
                                  <p style={{ margin: "3px 0 0", fontSize: 11, color: C.textSub }}>Mesa {p.table_number} · {new Date(p.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })} · {p.payment_method === "cash" ? "💵 Cash" : "💳 Cartão"}</p>
                                  {p.observacoes && <p style={{ margin: "3px 0 0", fontSize: 11, color: C.blue }}>📝 {p.observacoes}</p>}
                                </div>
                                <span style={{ fontWeight: 800, color: C.gold, fontSize: 14 }}>{Number(p.total || 0).toFixed(0)} Kz</span>
                              </div>
                              {(p.itens || []).length > 0 && (
                                <div style={{ padding: "6px 14px 10px", borderTop: `1px solid ${C.border}20` }}>
                                  {(p.itens || []).map((item, ii) => (
                                    <div key={ii} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.textSub, padding: "2px 0" }}>
                                      <span>{item.quantity}× {item.item_name}</span>
                                      <span style={{ color: C.textMain }}>{Number(item.subtotal).toFixed(0)} Kz</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                          <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: C.gold + "15", borderRadius: 10, border: `1px solid ${C.gold}30` }}>
                            <span style={{ fontWeight: 800, color: C.textMain, fontSize: 13 }}>Total do dia</span>
                            <span style={{ fontWeight: 900, color: C.gold, fontSize: 15 }}>{Number(dia.total_vendas).toFixed(0)} Kz</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", background: C.purple + "15", borderRadius: 10, border: `1px solid ${C.purple}30`, marginTop: 4 }}>
                    <span style={{ fontWeight: 800, color: C.textMain }}>Total da semana</span>
                    <span style={{ fontWeight: 900, color: C.purple, fontSize: 16 }}>{semana.total_vendas.toFixed(0)} Kz</span>
                  </div>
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

