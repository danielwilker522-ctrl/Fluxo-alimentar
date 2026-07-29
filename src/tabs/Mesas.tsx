import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { QRModal } from "../components/QRModal";
import { ComandaModal } from "../components/ComandaModal";
import { sbFetch, mesaLink, qrImageUrl } from "../lib/supabase";
import type { Restaurant, ShowToast, Mesa, MesaStatus, Comanda } from "../types";

export function MesasTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [mesas, setMesas] = useState<Mesa[]>([]); const [loading, setLoading] = useState(true);
  const [num, setNum] = useState(""); const [cap, setCap] = useState(""); const [saving, setSaving] = useState(false);
  const [qrMesa, setQrMesa] = useState<Mesa | null>(null);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [viewingComanda, setViewingComanda] = useState<Comanda | null>(null);
  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      const [m, c] = await Promise.all([
        sbFetch<Mesa[]>(`mesas?restaurant_id=eq.${restaurant.id}&select=*&order=table_number.asc`),
        sbFetch<Comanda[]>(`comandas?restaurant_id=eq.${restaurant.id}&status=eq.aberta&select=*`),
      ]);
      setMesas(m || []); setComandas(c || []);
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    if (!num) return showToast("Número obrigatório", "error"); setSaving(true);
    try { await sbFetch("mesas", { method: "POST", body: JSON.stringify({ table_number: Number(num), capacity: Number(cap) || 4, status: "free", restaurant_id: restaurant.id }) }); showToast("Mesa criada!"); setNum(""); setCap(""); load(); } catch (e) { showToast((e as Error).message, "error"); } finally { setSaving(false); }
  };
  const toggle = async (m: Mesa) => {
    if (m.status !== "free" && comandas.some(c => c.table_number === m.table_number)) {
      return showToast("Esta mesa tem uma conta aberta. Usa \"Ver Conta\" → \"Fechar Conta\" para libertar a mesa em segurança.", "error");
    }
    try { await sbFetch(`mesas?id=eq.${m.id}`, { method: "PATCH", body: JSON.stringify({ status: m.status === "free" ? "occupied" : "free" }) }); load(); } catch (e) { showToast((e as Error).message, "error"); }
  };
  const del = async (id: number) => { if (!confirm("Eliminar?")) return; try { await sbFetch(`mesas?id=eq.${id}`, { method: "DELETE" }); showToast("Eliminada!"); load(); } catch (e) { showToast((e as Error).message, "error"); } };
  const printAll = () => {
    if (mesas.length === 0) return showToast("Nenhuma mesa para imprimir", "error");
    const win = window.open("", "_blank");
    if (!win) return showToast("O browser bloqueou o pop-up. Permite pop-ups para imprimir.", "error");
    const cards = mesas.map((m: Mesa) => {
      const link = mesaLink(restaurant.id, m.table_number);
      const img = qrImageUrl(link, 260);
      return `<div style="page-break-inside:avoid;border:1px solid #ddd;border-radius:12px;padding:20px;text-align:center;width:240px;display:inline-block;margin:10px;vertical-align:top">
        <img src="${img}" width="220" height="220" />
        <p style="font-weight:800;font-size:18px;margin:12px 0 2px;font-family:Arial,sans-serif">Mesa ${m.table_number}</p>
        <p style="font-size:11px;color:#888;font-family:Arial,sans-serif;margin:0">${restaurant.nome}</p>
      </div>`;
    }).join("");
    win.document.write(`<!DOCTYPE html><html><head><title>QR Codes — ${restaurant.nome}</title></head><body style="margin:0;padding:24px;text-align:center;background:#fff">${cards}</body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 800);
  };
  const sColor = (s: MesaStatus) => s === "free" ? C.success : s === "occupied" ? C.danger : C.orange;
  const sLabel = (s: MesaStatus) => s === "free" ? "Livre" : s === "occupied" ? "Ocupada" : "Reservada";
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Mesas" subtitle={`${mesas.length} mesa(s)`} restaurant={restaurant} />
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 18 }}>
        <Btn variant="outline" icon="download" onClick={printAll}>Imprimir todos os QR Codes</Btn>
      </div>
      <Card style={{ padding: 24, marginBottom: 18 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: C.textMain }}>Nova Mesa</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}><Input label="Número" value={num} onChange={setNum} placeholder="Ex: 1" type="number" /><Input label="Capacidade" value={cap} onChange={setCap} placeholder="Ex: 4" type="number" /></div>
        <Btn variant="primary" icon="plus" onClick={save} disabled={saving} style={{ marginTop: 14 }}>{saving ? "A guardar..." : "Criar Mesa"}</Btn>
      </Card>
      {loading ? <Spinner /> : mesas.length === 0 ? <Card style={{ padding: 60, textAlign: "center" }}><Icon name="chair" size={34} color={C.textMuted} /><p style={{ color: C.textSub, marginTop: 12 }}>Nenhuma mesa</p></Card> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
          {mesas.map((m: Mesa) => {
            const comanda = comandas.find(c => c.table_number === m.table_number);
            return (
            <Card key={m.id} style={{ padding: 18, textAlign: "center", border: `1px solid ${comanda ? C.gold : sColor(m.status)}25` }}>
              <div style={{ width: 44, height: 44, borderRadius: 11, background: sColor(m.status) + "15", border: `1px solid ${sColor(m.status)}25`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}><Icon name="chair" size={20} color={sColor(m.status)} /></div>
              <p style={{ margin: "0 0 2px", fontWeight: 700, fontSize: 16, color: C.textMain }}>Mesa {m.table_number}</p>
              <p style={{ margin: "0 0 8px", fontSize: 12, color: C.textSub }}>👥 {m.capacity}</p>
              <Badge color={sColor(m.status)}>{sLabel(m.status)}</Badge>
              {comanda && (
                <Btn variant="primary" size="sm" onClick={() => setViewingComanda(comanda)} style={{ width: "100%", justifyContent: "center", marginTop: 10, marginBottom: 6 }}>
                  Ver Conta · {comanda.cliente_nome.split(" ")[0]}
                </Btn>
              )}
              <div style={{ display: "flex", gap: 6, marginTop: 8, justifyContent: "center" }}>
                <Btn variant="outline" size="sm" onClick={() => setQrMesa(m)}><Icon name="scan" size={12} color={C.gold} /></Btn>
                <Btn variant="dark" size="sm" onClick={() => toggle(m)} style={{ fontSize: 11 }}>🔄</Btn>
                <Btn variant="danger" size="sm" onClick={() => del(m.id)}><Icon name="trash" size={12} color={C.danger} /></Btn>
              </div>
            </Card>
          );})}
        </div>
      )}
      {qrMesa && <QRModal mesa={qrMesa} restaurant={restaurant} showToast={showToast} onClose={() => setQrMesa(null)} />}
      {viewingComanda && <ComandaModal comanda={viewingComanda} showToast={showToast} onClose={() => setViewingComanda(null)} onClosed={() => { setViewingComanda(null); load(); }} />}
    </div>
  );
}
