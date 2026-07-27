import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, Reserva, ReservaStatus, Mesa } from "../types";

interface ReservaForm {
  cliente_nome: string;
  telefone: string;
  data_reserva: string;
  hora_reserva: string;
  num_pessoas: string;
  mesa_id: string;
  observacoes: string;
}
const emptyForm: ReservaForm = { cliente_nome: "", telefone: "", data_reserva: "", hora_reserva: "", num_pessoas: "2", mesa_id: "", observacoes: "" };

const statusColor = (s: ReservaStatus) =>
  s === "confirmada" ? C.success : s === "cancelada" ? C.danger : s === "concluida" ? C.textSub : C.orange;
const statusLabel = (s: ReservaStatus) =>
  s === "confirmada" ? "Confirmada" : s === "cancelada" ? "Cancelada" : s === "concluida" ? "Concluída" : "Pendente";

export function ReservasTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [mesas, setMesas] = useState<Mesa[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ReservaForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<"todas" | "hoje" | "pendente">("hoje");

  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      const [r, m] = await Promise.all([
        sbFetch<Reserva[]>(`reservas?restaurant_id=eq.${restaurant.id}&select=*&order=data_reserva.asc,hora_reserva.asc`),
        sbFetch<Mesa[]>(`mesas?restaurant_id=eq.${restaurant.id}&select=*&order=table_number.asc`),
      ]);
      setReservas(r || []); setMesas(m || []);
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); }, [load]);

  const f = (k: keyof ReservaForm) => (v: string) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.cliente_nome || !form.data_reserva || !form.hora_reserva) return showToast("Preencha nome, data e hora", "error");
    setSaving(true);
    try {
      await sbFetch("reservas", {
        method: "POST",
        body: JSON.stringify({
          restaurant_id: restaurant.id,
          cliente_nome: form.cliente_nome,
          telefone: form.telefone || null,
          data_reserva: form.data_reserva,
          hora_reserva: form.hora_reserva,
          num_pessoas: Number(form.num_pessoas) || 2,
          mesa_id: form.mesa_id ? Number(form.mesa_id) : null,
          observacoes: form.observacoes || null,
          status: "pendente",
        }),
      });
      showToast("Reserva criada!"); setForm(emptyForm); setShowForm(false); load();
    } catch (e) { showToast((e as Error).message, "error"); } finally { setSaving(false); }
  };

  const updateStatus = async (id: number, status: ReservaStatus) => {
    try { await sbFetch(`reservas?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); load(); }
    catch (e) { showToast((e as Error).message, "error"); }
  };

  const del = async (id: number) => {
    if (!confirm("Eliminar esta reserva?")) return;
    try { await sbFetch(`reservas?id=eq.${id}`, { method: "DELETE" }); showToast("Eliminada!"); load(); }
    catch (e) { showToast((e as Error).message, "error"); }
  };

  const hoje = new Date().toISOString().split("T")[0];
  const filtered = reservas.filter(r => filter === "todas" ? true : filter === "hoje" ? r.data_reserva === hoje : r.status === "pendente");

  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Reservas" subtitle={`${filtered.length} reserva(s)`} restaurant={restaurant} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {(["hoje", "pendente", "todas"] as const).map(fl => (
            <button key={fl} onClick={() => setFilter(fl)} style={{ padding: "6px 14px", borderRadius: 20, border: `1px solid ${filter === fl ? C.gold : C.border}`, background: filter === fl ? C.gold + "15" : "transparent", color: filter === fl ? C.gold : C.textSub, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>
              {fl === "hoje" ? "Hoje" : fl === "pendente" ? "Pendentes" : "Todas"}
            </button>
          ))}
        </div>
        <Btn variant="primary" icon="plus" onClick={() => { setForm(emptyForm); setShowForm(true); }}>Nova Reserva</Btn>
      </div>

      {showForm && (
        <Card style={{ padding: 24, marginBottom: 18 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: C.textMain }}>Nova Reserva</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Input label="Nome do cliente" value={form.cliente_nome} onChange={f("cliente_nome")} placeholder="Ex: Maria Silva" />
            <Input label="Telefone" value={form.telefone} onChange={f("telefone")} placeholder="+244 ..." />
            <Input label="Data" value={form.data_reserva} onChange={f("data_reserva")} type="date" />
            <Input label="Hora" value={form.hora_reserva} onChange={f("hora_reserva")} type="time" />
            <Input label="Nº de pessoas" value={form.num_pessoas} onChange={f("num_pessoas")} type="number" />
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>Mesa (opcional)</label>
              <select value={form.mesa_id} onChange={e => f("mesa_id")(e.target.value)} style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`, background: C.surface2, color: C.textMain, fontSize: 14, fontFamily: "Inter, sans-serif", boxSizing: "border-box" }}>
                <option value="">Sem mesa definida</option>
                {mesas.map(m => <option key={m.id} value={m.id}>Mesa {m.table_number} ({m.capacity} lugares)</option>)}
              </select>
            </div>
            <div style={{ gridColumn: "1/-1" }}><Input label="Observações" value={form.observacoes} onChange={f("observacoes")} placeholder="Ex: aniversário, alergia a marisco..." /></div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <Btn variant="primary" onClick={save} disabled={saving}>{saving ? "A guardar..." : "Criar Reserva"}</Btn>
            <Btn variant="ghost" onClick={() => setShowForm(false)}>Cancelar</Btn>
          </div>
        </Card>
      )}

      {loading ? <Spinner /> : filtered.length === 0 ? (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <Icon name="clock" size={34} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 12 }}>Nenhuma reserva encontrada</p>
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((r: Reserva) => {
            const mesa = mesas.find(m => m.id === r.mesa_id);
            return (
              <Card key={r.id} style={{ padding: 18, border: `1px solid ${statusColor(r.status)}30` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5, flexWrap: "wrap" }}>
                      <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 14 }}>{r.cliente_nome}</p>
                      <Badge color={statusColor(r.status)}>{statusLabel(r.status)}</Badge>
                      {mesa && <Badge color={C.blue}>Mesa {mesa.table_number}</Badge>}
                    </div>
                    <p style={{ margin: 0, fontSize: 12, color: C.textSub }}>
                      📅 {new Date(r.data_reserva + "T12:00:00").toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "2-digit" })} · 🕐 {r.hora_reserva} · 👥 {r.num_pessoas} pessoa(s)
                      {r.telefone && <> · 📞 {r.telefone}</>}
                    </p>
                    {r.observacoes && <p style={{ margin: "3px 0 0", fontSize: 12, color: C.blue }}>📝 {r.observacoes}</p>}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {r.status === "pendente" && <Btn variant="success" size="sm" onClick={() => updateStatus(r.id, "confirmada")}>Confirmar</Btn>}
                    {(r.status === "pendente" || r.status === "confirmada") && <Btn variant="primary" size="sm" onClick={() => updateStatus(r.id, "concluida")}>Concluir</Btn>}
                    {r.status !== "cancelada" && r.status !== "concluida" && <Btn variant="danger" size="sm" onClick={() => updateStatus(r.id, "cancelada")}>Cancelar</Btn>}
                    <Btn variant="outline" size="sm" onClick={() => del(r.id)}><Icon name="trash" size={12} color={C.danger} /></Btn>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
