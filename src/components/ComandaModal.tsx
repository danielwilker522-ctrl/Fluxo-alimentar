import { useState, useEffect } from "react";
import { C } from "../theme";
import { Btn, Spinner, Badge } from "./ui";
import { sbFetch } from "../lib/supabase";
import type { Comanda, Order, ShowToast } from "../types";

export function ComandaModal({ comanda, onClose, onClosed, showToast }: { comanda: Comanda; onClose: () => void; onClosed: () => void; showToast: ShowToast }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const o = await sbFetch<Order[]>(`orders?comanda_id=eq.${comanda.id}&select=*&order=created_at.asc`);
        setOrders(o || []);
      } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
    })();
  }, [comanda.id]);

  const total = orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + Number(o.total || 0), 0);

  const fecharConta = async () => {
    setClosing(true);
    try {
      await sbFetch(`comandas?id=eq.${comanda.id}`, { method: "PATCH", body: JSON.stringify({ status: "fechada", total, fechada_em: new Date().toISOString() }) });
      const mesaRow = await sbFetch<{ id: number }[]>(`mesas?restaurant_id=eq.${comanda.restaurant_id}&table_number=eq.${comanda.table_number}&select=id&limit=1`);
      if (mesaRow?.[0]) await sbFetch(`mesas?id=eq.${mesaRow[0].id}`, { method: "PATCH", body: JSON.stringify({ status: "free" }) });
      showToast("Conta fechada!");
      onClosed();
    } catch (e) { showToast((e as Error).message, "error"); } finally { setClosing(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000B0", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 26, maxWidth: 420, width: "100%", maxHeight: "80vh", overflowY: "auto" }}>
        <p style={{ margin: "0 0 2px", fontWeight: 800, fontSize: 17, color: C.textMain }}>Mesa {comanda.table_number} · {comanda.cliente_nome}</p>
        <p style={{ margin: "0 0 18px", fontSize: 12, color: C.textSub }}>Conta aberta desde {new Date(comanda.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>

        {loading ? <Spinner /> : orders.length === 0 ? (
          <p style={{ color: C.textMuted, fontSize: 13, textAlign: "center", padding: "20px 0" }}>Ainda sem pedidos nesta conta</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
            {orders.map(o => (
              <div key={o.id} style={{ background: C.surface2, borderRadius: 10, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", opacity: o.status === "cancelled" ? 0.5 : 1 }}>
                <div>
                  <p style={{ margin: 0, fontSize: 13, color: C.textMain, fontWeight: 600 }}>Pedido #{o.id}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: C.textSub }}>{new Date(o.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {o.status === "cancelled" && <Badge color={C.danger}>Cancelado</Badge>}
                  <span style={{ fontWeight: 700, color: C.gold, fontSize: 14 }}>{Number(o.total || 0).toFixed(0)} Kz</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", background: C.gold + "15", borderRadius: 10, border: `1px solid ${C.gold}30`, marginBottom: 16 }}>
          <span style={{ fontWeight: 800, color: C.textMain }}>Total da conta</span>
          <span style={{ fontWeight: 900, color: C.gold, fontSize: 17 }}>{total.toFixed(0)} Kz</span>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="success" onClick={fecharConta} disabled={closing} style={{ flex: 1, justifyContent: "center" }} icon="check">{closing ? "A fechar..." : "Fechar Conta"}</Btn>
          <Btn variant="ghost" onClick={onClose}>Fechar</Btn>
        </div>
      </div>
    </div>
  );
}
