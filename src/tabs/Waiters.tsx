import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, ChamadaGarcom } from "../types";

export function WaitersTab({ restaurant, showToast, onCountChange }: { restaurant: Restaurant; showToast: ShowToast; onCountChange?: (n: number) => void }) {
  const [calls, setCalls] = useState<ChamadaGarcom[]>([]); const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try { const c = await sbFetch<ChamadaGarcom[]>(`chamadas_garcom?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc&limit=50`); setCalls(c || []); onCountChange?.((c || []).filter(x => x.status === "pendente").length); }
    catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); const i = setInterval(load, 6000); return () => clearInterval(i); }, [load]);
  const resolve = async (id: number) => { try { await sbFetch(`chamadas_garcom?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ status: "atendido" }) }); showToast("Marcado como atendido!"); load(); } catch (e) { showToast((e as Error).message, "error"); } };
  const pendentes = calls.filter(c => c.status === "pendente");
  const atendidas = calls.filter(c => c.status === "atendido");
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Chamadas de Atendente" subtitle={`${pendentes.length} pendente(s) · histórico apagado à meia-noite`} restaurant={restaurant} />
      {loading ? <Spinner /> : <>
        {pendentes.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 700, color: C.danger, textTransform: "uppercase", letterSpacing: 1 }}>Pendentes</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {pendentes.map((c: ChamadaGarcom) => (
                <Card key={c.id} style={{ padding: 18, border: `1px solid ${C.danger}50` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 12, background: C.danger + "20", display: "flex", alignItems: "center", justifyContent: "center", animation: "pulse 1.5s infinite" }}><Icon name="handBell" size={20} color={C.danger} /></div>
                      <div><p style={{ margin: 0, fontWeight: 800, color: C.textMain, fontSize: 16 }}>Mesa {c.table_number}</p><p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>{new Date(c.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p></div>
                    </div>
                    <Btn variant="success" icon="check" onClick={() => resolve(c.id)}>Marcar atendido</Btn>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
        <div>
          <h3 style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 700, color: C.textSub, textTransform: "uppercase", letterSpacing: 1 }}>Histórico de hoje</h3>
          {atendidas.length === 0 ? <Card style={{ padding: 40, textAlign: "center" }}><p style={{ color: C.textSub }}>Nenhuma chamada atendida hoje</p></Card> : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {atendidas.map((c: ChamadaGarcom) => (
                <Card key={c.id} style={{ padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <p style={{ margin: 0, fontWeight: 600, color: C.textSub, fontSize: 13 }}>Mesa {c.table_number} · {new Date(c.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>
                    <Badge color={C.success}>Atendido</Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </>}
    </div>
  );
}
