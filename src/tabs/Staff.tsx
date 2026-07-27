import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, Funcionario, FuncionarioCargo } from "../types";

interface FuncionarioForm {
  nome: string;
  cargo: FuncionarioCargo;
  telefone: string;
  email: string;
}
const emptyForm: FuncionarioForm = { nome: "", cargo: "garcom", telefone: "", email: "" };

const cargoLabel = (c: string) =>
  c === "gerente" ? "Gerente" : c === "garcom" ? "Garçom" : c === "cozinha" ? "Cozinha" : c === "caixa" ? "Caixa" : "Outro";

const cargoColor = (c: string) =>
  c === "gerente" ? C.gold : c === "garcom" ? C.blue : c === "cozinha" ? C.orange : c === "caixa" ? C.success : C.purple;

export function StaffTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [staff, setStaff] = useState<Funcionario[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Funcionario | null>(null);
  const [form, setForm] = useState<FuncionarioForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try {
      const d = await sbFetch<Funcionario[]>(`funcionarios?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc`);
      setStaff(d || []);
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); }, [load]);

  const f = (k: keyof FuncionarioForm) => (v: string) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.nome) return showToast("Nome obrigatório", "error");
    setSaving(true);
    try {
      if (editing) {
        await sbFetch(`funcionarios?id=eq.${editing.id}`, { method: "PATCH", body: JSON.stringify(form) });
        showToast("Funcionário atualizado!");
      } else {
        await sbFetch("funcionarios", { method: "POST", body: JSON.stringify({ ...form, restaurant_id: restaurant.id, ativo: true }) });
        showToast("Funcionário adicionado!");
      }
      setForm(emptyForm); setEditing(null); setShowForm(false); load();
    } catch (e) { showToast((e as Error).message, "error"); } finally { setSaving(false); }
  };

  const toggleAtivo = async (fnc: Funcionario) => {
    try { await sbFetch(`funcionarios?id=eq.${fnc.id}`, { method: "PATCH", body: JSON.stringify({ ativo: !fnc.ativo }) }); load(); }
    catch (e) { showToast((e as Error).message, "error"); }
  };

  const del = async (id: number) => {
    if (!confirm("Eliminar este funcionário?")) return;
    try { await sbFetch(`funcionarios?id=eq.${id}`, { method: "DELETE" }); showToast("Eliminado!"); load(); }
    catch (e) { showToast((e as Error).message, "error"); }
  };

  const startEdit = (fnc: Funcionario) => {
    setEditing(fnc);
    setForm({ nome: fnc.nome, cargo: (fnc.cargo as FuncionarioCargo) || "outro", telefone: fnc.telefone || "", email: fnc.email || "" });
    setShowForm(true);
  };

  const ativos = staff.filter(s => s.ativo).length;

  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Funcionários" subtitle={`${staff.length} funcionário(s) · ${ativos} ativo(s)`} restaurant={restaurant} />
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 18 }}>
        <Btn variant="primary" icon="plus" onClick={() => { setEditing(null); setForm(emptyForm); setShowForm(true); }}>Novo Funcionário</Btn>
      </div>

      {showForm && (
        <Card style={{ padding: 24, marginBottom: 18 }}>
          <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: C.textMain }}>{editing ? "Editar Funcionário" : "Novo Funcionário"}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Input label="Nome" value={form.nome} onChange={f("nome")} placeholder="Ex: João Manuel" />
            <div>
              <label style={{ fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>Cargo</label>
              <select value={form.cargo} onChange={e => f("cargo")(e.target.value)} style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`, background: C.surface2, color: C.textMain, fontSize: 14, fontFamily: "Inter, sans-serif", boxSizing: "border-box" }}>
                <option value="gerente">Gerente</option>
                <option value="garcom">Garçom</option>
                <option value="cozinha">Cozinha</option>
                <option value="caixa">Caixa</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <Input label="Telefone" value={form.telefone} onChange={f("telefone")} placeholder="+244 ..." />
            <Input label="Email" value={form.email} onChange={f("email")} placeholder="email@exemplo.com" type="email" />
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <Btn variant="primary" onClick={save} disabled={saving}>{saving ? "A guardar..." : editing ? "Guardar Alterações" : "Adicionar"}</Btn>
            <Btn variant="ghost" onClick={() => { setShowForm(false); setEditing(null); }}>Cancelar</Btn>
          </div>
        </Card>
      )}

      {loading ? <Spinner /> : staff.length === 0 ? (
        <Card style={{ padding: 60, textAlign: "center" }}>
          <Icon name="users" size={34} color={C.textMuted} />
          <p style={{ color: C.textSub, marginTop: 12 }}>Nenhum funcionário registado</p>
        </Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
          {staff.map((fnc: Funcionario) => (
            <Card key={fnc.id} style={{ padding: 18, opacity: fnc.ativo ? 1 : 0.55 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <div style={{ width: 42, height: 42, borderRadius: 11, background: cargoColor(fnc.cargo) + "20", border: `1px solid ${cargoColor(fnc.cargo)}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Icon name="users" size={18} color={cargoColor(fnc.cargo)} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: C.textMain, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fnc.nome}</p>
                  <Badge color={cargoColor(fnc.cargo)}>{cargoLabel(fnc.cargo)}</Badge>
                </div>
              </div>
              {fnc.telefone && <p style={{ margin: "0 0 2px", fontSize: 12, color: C.textSub }}>📞 {fnc.telefone}</p>}
              {fnc.email && <p style={{ margin: "0 0 10px", fontSize: 12, color: C.textSub, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>✉️ {fnc.email}</p>}
              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                <Btn variant="dark" size="sm" onClick={() => toggleAtivo(fnc)} style={{ flex: 1, justifyContent: "center" }}>{fnc.ativo ? "Desativar" : "Ativar"}</Btn>
                <Btn variant="outline" size="sm" onClick={() => startEdit(fnc)}><Icon name="edit" size={12} color={C.gold} /></Btn>
                <Btn variant="danger" size="sm" onClick={() => del(fnc.id)}><Icon name="trash" size={12} color={C.danger} /></Btn>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
