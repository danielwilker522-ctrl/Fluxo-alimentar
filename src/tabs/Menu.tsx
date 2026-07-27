import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Spinner, Badge, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, MenuItem } from "../types";

interface MenuForm {
  name: string;
  description: string;
  price: string;
  category: string;
  image_url: string;
  available: boolean;
}
const emptyForm: MenuForm = { name: "", description: "", price: "", category: "", image_url: "", available: true };

export function MenuTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [items, setItems] = useState<MenuItem[]>([]); const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState<MenuForm>(emptyForm);
  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try { const d = await sbFetch<MenuItem[]>(`menu_itens?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc`); setItems(d || []); }
    catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    if (!form.name || !form.price) return showToast("Nome e preço obrigatórios", "error");
    try {
      const body = { ...form, price: Number(form.price), restaurant_id: restaurant.id };
      if (editing) await sbFetch(`menu_itens?id=eq.${editing.id}`, { method: "PATCH", body: JSON.stringify(body) });
      else await sbFetch("menu_itens", { method: "POST", body: JSON.stringify(body) });
      showToast(editing ? "Atualizado!" : "Criado!"); setShowForm(false); setEditing(null); setForm(emptyForm); load();
    } catch (e) { showToast((e as Error).message, "error"); }
  };
  const del = async (id: number) => { if (!confirm("Eliminar?")) return; try { await sbFetch(`menu_itens?id=eq.${id}`, { method: "DELETE" }); showToast("Eliminado!"); load(); } catch (e) { showToast((e as Error).message, "error"); } };
  const f = (k: keyof MenuForm) => (v: string | boolean) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Menu" subtitle={`${items.length} item(ns)`} restaurant={restaurant} />
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 18 }}><Btn variant="primary" icon="plus" onClick={() => { setEditing(null); setForm(emptyForm); setShowForm(true); }}>Novo Item</Btn></div>
      {showForm && (
        <Card style={{ padding: 26, marginBottom: 22 }}>
          <h3 style={{ margin: "0 0 18px", fontSize: 16, fontWeight: 700, color: C.textMain }}>{editing ? "Editar" : "Novo Item"}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <Input label="Nome" value={form.name} onChange={f("name")} placeholder="Ex: Frango Grelhado" />
            <Input label="Preço (Kz)" value={form.price} onChange={f("price")} placeholder="0" type="number" />
            <Input label="Categoria" value={form.category} onChange={f("category")} placeholder="Ex: Pratos Principais" />
            <Input label="URL da Imagem" value={form.image_url} onChange={f("image_url")} placeholder="https://..." />
            <div style={{ gridColumn: "1/-1" }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>Descrição</label>
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Descrição..." style={{ width: "100%", padding: 12, borderRadius: 10, border: `1.5px solid ${C.border}`, background: C.surface2, color: C.textMain, fontSize: 14, fontFamily: "Inter, sans-serif", resize: "vertical", minHeight: 80, boxSizing: "border-box" }} />
            </div>
            {form.image_url && (
              <div style={{ gridColumn: "1/-1" }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 8 }}>Pré-visualização</label>
                <div style={{ width: "100%", maxWidth: 300, height: 160, borderRadius: 12, overflow: "hidden", border: `1px solid ${C.border}`, background: C.surface2 }}>
                  <img src={form.image_url} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} onError={e => (e.target as HTMLImageElement).style.display = "none"} />
                </div>
              </div>
            )}
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}><input type="checkbox" checked={form.available} onChange={e => setForm(p => ({ ...p, available: e.target.checked }))} /><span style={{ color: C.textSub, fontSize: 13 }}>Disponível</span></label>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 18 }}><Btn variant="primary" onClick={save}>Guardar</Btn><Btn variant="ghost" onClick={() => { setShowForm(false); setEditing(null); }}>Cancelar</Btn></div>
        </Card>
      )}
      {loading ? <Spinner /> : items.length === 0 ? <Card style={{ padding: 60, textAlign: "center" }}><Icon name="food" size={36} color={C.textMuted} /><p style={{ color: C.textSub, marginTop: 12 }}>Nenhum item</p></Card> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))", gap: 14 }}>
          {items.map((item: MenuItem) => (
            <Card key={item.id} style={{ overflow: "hidden" }}>
              <div style={{ width: "100%", height: 160, overflow: "hidden", background: C.surface2, position: "relative", flexShrink: 0 }}>
                {item.image_url && <img src={item.image_url} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} onError={e => (e.target as HTMLImageElement).style.display = "none"} />}
                {!item.image_url && <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="food" size={36} color={C.textMuted} /></div>}
                <div style={{ position: "absolute", top: 10, right: 10 }}><Badge color={item.available ? C.success : C.danger}>{item.available ? "Disponível" : "Indisponível"}</Badge></div>
              </div>
              <div style={{ padding: 16 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: C.textMain }}>{item.name}</h3>
                {item.description && <p style={{ margin: "0 0 8px", fontSize: 13, color: C.textSub, lineHeight: 1.5 }}>{item.description}</p>}
                {item.category && <p style={{ margin: "0 0 10px", fontSize: 12, color: C.gold, display: "flex", alignItems: "center", gap: 4 }}><Icon name="tag" size={11} color={C.gold} />{item.category}</p>}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: C.gold }}>{Number(item.price).toFixed(0)} Kz</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn variant="dark" size="sm" onClick={() => { setEditing(item); setForm({ name: item.name, description: item.description || "", price: String(item.price), category: item.category || "", image_url: item.image_url || "", available: item.available ?? true }); setShowForm(true); }}><Icon name="edit" size={13} color={C.textSub} /></Btn>
                    <Btn variant="danger" size="sm" onClick={() => del(item.id)}><Icon name="trash" size={13} color={C.danger} /></Btn>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
