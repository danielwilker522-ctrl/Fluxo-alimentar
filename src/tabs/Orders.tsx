import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, Order, OrderItemRow, OrderStatus } from "../types";

export function OrdersTab({ restaurant, showToast, onPendingCount }: { restaurant: Restaurant; showToast: ShowToast; onPendingCount?: (n: number) => void }) {
  const [orders, setOrders] = useState<Order[]>([]); const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); const [expandedId, setExpandedId] = useState<number | null>(null); const [orderItems, setOrderItems] = useState<Record<number, OrderItemRow[]>>({});
  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try { const o = await sbFetch<Order[]>(`orders?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc`); setOrders(o || []); onPendingCount?.((o || []).filter(x => x.status === "pending").length); } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); const i = setInterval(load, 8000); return () => clearInterval(i); }, [load]);
  const loadItems = async (orderId: number) => {
    if (expandedId === orderId) { setExpandedId(null); return; }
    try { if (!orderItems[orderId]) { const items = await sbFetch<OrderItemRow[]>(`orders_itens?order_id=eq.${orderId}&select=*`); setOrderItems(prev => ({ ...prev, [orderId]: items || [] })); } setExpandedId(orderId); } catch (e) { showToast((e as Error).message, "error"); }
  };
  const update = async (id: number, status: OrderStatus) => { try { await sbFetch(`orders?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); showToast("Atualizado!"); load(); } catch (e) { showToast((e as Error).message, "error"); } };
  const sColor = (s: OrderStatus) => s === "completed" ? C.success : s === "pending" ? C.orange : s === "cancelled" ? C.danger : C.blue;
  const sLabel = (s: OrderStatus) => s === "completed" ? "Concluído" : s === "pending" ? "Pendente" : s === "cancelled" ? "Cancelado" : "Em preparação";
  const pendingCount = orders.filter(o => o.status === "pending").length;
  const filtered = filter === "all" ? orders : orders.filter(o => o.status === filter);
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Pedidos" subtitle={`${filtered.length} pedido(s) — últimas 24h`} restaurant={restaurant} pendingCount={pendingCount} />
      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        {(["all", "pending", "preparing", "completed", "cancelled"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "6px 14px", borderRadius: 20, border: `1px solid ${filter === f ? C.gold : C.border}`, background: filter === f ? C.gold + "15" : "transparent", color: filter === f ? C.gold : C.textSub, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>
            {f === "all" ? "Todos" : f === "pending" ? `Pendentes${pendingCount > 0 ? ` (${pendingCount})` : ""}` : f === "preparing" ? "Em preparação" : f === "completed" ? "Concluídos" : "Cancelados"}
          </button>
        ))}
      </div>
      {loading ? <Spinner /> : filtered.length === 0 ? (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <Icon name="orders" size={34} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 12 }}>Nenhum pedido nas últimas 24h</p>
          <p style={{ color: C.textMuted, fontSize: 12, marginTop: 6 }}>Pedidos mais antigos estão em Arquivo de Pedidos</p>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((o: Order) => (
            <Card key={o.id} style={{ padding: 18, border: o.status === "pending" ? `1px solid ${C.orange}50` : `1px solid ${C.border}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5, flexWrap: "wrap" }}>
                    <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 14 }}>{o.customer_name || "Cliente"}</p>
                    <Badge color={sColor(o.status)}>{sLabel(o.status)}</Badge>
                    {o.payment_method && <Badge color={C.blue}>{o.payment_method === "cash" ? "💵 Cash" : "💳 Cartão"}</Badge>}
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>Mesa {o.table_number} · {new Date(o.created_at).toLocaleDateString("pt-PT")} {new Date(o.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>
                  {o.observacoes && <p style={{ margin: "3px 0 0", fontSize: 12, color: C.blue }}>📝 {o.observacoes}</p>}
                </div>
                <div style={{ textAlign: "right" }}>
                  <p style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: C.gold }}>{Number(o.total || 0).toFixed(0)} Kz</p>
                  <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                    <button onClick={() => loadItems(o.id)} style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${C.border}`, background: expandedId === o.id ? C.gold + "20" : C.surface2, color: expandedId === o.id ? C.gold : C.textSub, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>{expandedId === o.id ? "▲ Fechar" : "▼ Ver itens"}</button>
                    {o.status === "pending" && <Btn variant="success" size="sm" onClick={() => update(o.id, "preparing")}>✓ Validar</Btn>}
                    {o.status === "preparing" && <Btn variant="primary" size="sm" onClick={() => update(o.id, "completed")}>✓ Pronto</Btn>}
                    {(o.status === "pending" || o.status === "preparing") && <Btn variant="danger" size="sm" onClick={() => update(o.id, "cancelled")}><Icon name="trash" size={12} color={C.danger} /></Btn>}
                  </div>
                </div>
              </div>
              {expandedId === o.id && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}`, animation: "fadeIn .2s ease" }}>
                  {(orderItems[o.id] || []).length === 0 ? <p style={{ color: C.textMuted, fontSize: 13 }}>Sem itens</p> : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {(orderItems[o.id] || []).map((item: OrderItemRow, i: number) => (
                        <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: C.surface2, borderRadius: 10 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ width: 26, height: 26, borderRadius: 6, background: C.gold + "20", color: C.gold, fontSize: 12, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{item.quantity}×</span><span style={{ fontSize: 14, fontWeight: 600, color: C.textMain }}>{item.item_name}</span></div>
                          <span style={{ fontSize: 14, fontWeight: 700, color: C.gold }}>{Number(item.subtotal).toFixed(0)} Kz</span>
                        </div>
                      ))}
                      <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", borderTop: `1px solid ${C.border}`, marginTop: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: C.textSub }}>Total</span>
                        <span style={{ fontSize: 15, fontWeight: 900, color: C.gold }}>{Number(o.total).toFixed(0)} Kz</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
