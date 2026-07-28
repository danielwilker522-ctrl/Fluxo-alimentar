import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Card, Spinner, Badge, StatCard, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, Plano, Subscricao, Fatura } from "../types";

const estadoColor = (e: string) => e === "pago" ? C.success : e === "atrasado" ? C.danger : C.orange;
const estadoLabel = (e: string) => e === "pago" ? "Pago" : e === "atrasado" ? "Atrasado" : "Pendente";

export function BillingTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [loading, setLoading] = useState(true);
  const [planos, setPlanos] = useState<Plano[]>([]);
  const [subscricao, setSubscricao] = useState<Subscricao | null>(null);
  const [faturas, setFaturas] = useState<Fatura[]>([]);

  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      const [p, s, f] = await Promise.all([
        sbFetch<Plano[]>("planos?select=*&order=preco.asc"),
        sbFetch<Subscricao[]>(`subscricoes?restaurant_id=eq.${restaurant.id}&select=*&limit=1`),
        sbFetch<Fatura[]>(`faturas?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc`),
      ]);
      setPlanos(p || []);
      setSubscricao(s?.[0] || null);
      setFaturas(f || []);
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); }, [load]);

  if (loading) return <div style={{ animation: "fadeIn .4s ease" }}><Topbar title="Plano & Faturação" restaurant={restaurant} /><Spinner /></div>;

  const planoAtual = planos.find(p => p.id === subscricao?.plano_id) || planos.find(p => p.nome.toLowerCase() === restaurant.plano?.toLowerCase());
  const outrosPlanos = planos.filter(p => p.id !== planoAtual?.id);
  const pendentes = faturas.filter(f => f.estado !== "pago").length;

  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Plano & Faturação" subtitle="O teu plano atual, limites e histórico de faturas" restaurant={restaurant} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
        <StatCard icon="tag" label="Plano Atual" value={planoAtual?.nome || restaurant.plano || "—"} color={C.gold} />
        <StatCard icon="money" label="Mensalidade" value={`${Number(planoAtual?.preco || 0).toFixed(0)} Kz`} color={C.success} />
        <StatCard icon="check" label="Subscrição" value={subscricao?.status === "ativo" ? "Ativa" : subscricao?.status || "—"} color={subscricao?.status === "ativo" ? C.success : C.orange} />
        <StatCard icon="clip" label="Faturas pendentes" value={pendentes} color={pendentes > 0 ? C.danger : C.success} />
      </div>

      {planoAtual && (
        <Card style={{ padding: 24, marginBottom: 24, border: `1px solid ${C.gold}30` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
            <div>
              <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: C.textMain }}>{planoAtual.nome}</h3>
              {subscricao && <p style={{ margin: 0, fontSize: 13, color: C.textSub }}>Desde {new Date(subscricao.data_inicio || "").toLocaleDateString("pt-PT")} · Ciclo {subscricao.ciclo || "mensal"}</p>}
            </div>
            <p style={{ margin: 0, fontSize: 24, fontWeight: 900, color: C.gold }}>{Number(planoAtual.preco).toFixed(0)} <span style={{ fontSize: 13, color: C.textSub, fontWeight: 600 }}>Kz/mês</span></p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 16 }}>
            <div style={{ background: C.surface2, borderRadius: 10, padding: "10px 14px" }}><p style={{ margin: 0, fontSize: 11, color: C.textSub, textTransform: "uppercase" }}>Produtos</p><p style={{ margin: "2px 0 0", fontWeight: 700, color: C.textMain }}>{planoAtual.limite_produtos ?? "Ilimitado"}</p></div>
            <div style={{ background: C.surface2, borderRadius: 10, padding: "10px 14px" }}><p style={{ margin: 0, fontSize: 11, color: C.textSub, textTransform: "uppercase" }}>Funcionários</p><p style={{ margin: "2px 0 0", fontWeight: 700, color: C.textMain }}>{planoAtual.limite_funcionarios ?? "Ilimitado"}</p></div>
            <div style={{ background: C.surface2, borderRadius: 10, padding: "10px 14px" }}><p style={{ margin: 0, fontSize: 11, color: C.textSub, textTransform: "uppercase" }}>Mesas</p><p style={{ margin: "2px 0 0", fontWeight: 700, color: C.textMain }}>{planoAtual.limite_mesas ?? "Ilimitado"}</p></div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["tem_qrcode", "QR Code"], ["tem_relatorios", "Relatórios"], ["tem_delivery", "Delivery"], ["tem_reservas", "Reservas"], ["tem_api", "API"]].map(([key, label]) => {
              const ativo = Boolean(planoAtual[key as keyof Plano]);
              return <Badge key={key} color={ativo ? C.success : C.textMuted}>{ativo ? "✓" : "✕"} {label}</Badge>;
            })}
          </div>
        </Card>
      )}

      {outrosPlanos.length > 0 && (
        <>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: C.textSub, margin: "0 0 12px", textTransform: "uppercase", letterSpacing: 0.5 }}>Outros planos disponíveis</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 24 }}>
            {outrosPlanos.map(p => (
              <Card key={p.id} style={{ padding: 18 }}>
                <p style={{ margin: "0 0 4px", fontWeight: 700, color: C.textMain }}>{p.nome}</p>
                <p style={{ margin: "0 0 10px", fontSize: 18, fontWeight: 900, color: C.gold }}>{Number(p.preco).toFixed(0)} <span style={{ fontSize: 12, color: C.textSub, fontWeight: 600 }}>Kz/mês</span></p>
                <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>Até {p.limite_produtos ?? "∞"} produtos · {p.limite_mesas ?? "∞"} mesas</p>
              </Card>
            ))}
          </div>
          <p style={{ fontSize: 12, color: C.textMuted, marginTop: -12, marginBottom: 24 }}>Para mudar de plano, contacta o suporte do FoodFlow.</p>
        </>
      )}

      <h3 style={{ fontSize: 14, fontWeight: 700, color: C.textSub, margin: "0 0 12px", textTransform: "uppercase", letterSpacing: 0.5 }}>Histórico de Faturas</h3>
      {faturas.length === 0 ? (
        <Card style={{ padding: 50, textAlign: "center" }}>
          <Icon name="clip" size={32} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 10 }}>Ainda não há faturas emitidas</p>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {faturas.map(f => (
            <Card key={f.id} style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <p style={{ margin: "0 0 2px", fontWeight: 700, color: C.textMain, fontSize: 14 }}>{f.plano_nome}</p>
                <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>{new Date(f.created_at).toLocaleDateString("pt-PT", { day: "2-digit", month: "long", year: "numeric" })}{f.data_pagamento && ` · Pago em ${new Date(f.data_pagamento).toLocaleDateString("pt-PT")}`}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontWeight: 800, color: C.gold, fontSize: 15 }}>{Number(f.valor).toFixed(0)} Kz</span>
                <Badge color={estadoColor(f.estado)}>{estadoLabel(f.estado)}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
