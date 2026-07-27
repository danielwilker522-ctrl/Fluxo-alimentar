import { useState, useEffect, useCallback } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Spinner, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, ShowToast, Category } from "../types";

export function CategoriesTab({ restaurant, showToast }: { restaurant: Restaurant; showToast: ShowToast }) {
  const [cats, setCats] = useState<Category[]>([]); const [loading, setLoading] = useState(true);
  const [name, setName] = useState(""); const [desc, setDesc] = useState(""); const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    if (!restaurant) return; setLoading(true);
    try { const c = await sbFetch<Category[]>(`categories?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc`); setCats(c || []); } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  }, [restaurant]);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    if (!name) return showToast("Nome obrigatório", "error"); setSaving(true);
    try { await sbFetch("categories", { method: "POST", body: JSON.stringify({ name, description: desc, restaurant_id: restaurant.id }) }); showToast("Criada!"); setName(""); setDesc(""); load(); } catch (e) { showToast((e as Error).message, "error"); } finally { setSaving(false); }
  };
  const del = async (id: number) => { if (!confirm("Eliminar?")) return; try { await sbFetch(`categories?id=eq.${id}`, { method: "DELETE" }); showToast("Eliminada!"); load(); } catch (e) { showToast((e as Error).message, "error"); } };
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Categorias" subtitle={`${cats.length} categoria(s)`} restaurant={restaurant} />
      <Card style={{ padding: 24, marginBottom: 18 }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: C.textMain }}>Nova Categoria</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}><Input label="Nome" value={name} onChange={setName} placeholder="Ex: Entradas" /><Input label="Descrição" value={desc} onChange={setDesc} placeholder="Opcional" /></div>
        <Btn variant="primary" icon="plus" onClick={save} disabled={saving} style={{ marginTop: 14 }}>{saving ? "A guardar..." : "Criar"}</Btn>
      </Card>
      {loading ? <Spinner /> : cats.length === 0 ? <Card style={{ padding: 60, textAlign: "center" }}><Icon name="category" size={34} color={C.textMuted} /><p style={{ color: C.textSub, marginTop: 12 }}>Nenhuma categoria</p></Card> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {cats.map((c: Category) => (
            <Card key={c.id} style={{ padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: C.gold + "15", display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="tag" size={15} color={C.gold} /></div>
                <div><p style={{ margin: 0, fontWeight: 600, color: C.textMain, fontSize: 14 }}>{c.name}</p>{c.description && <p style={{ margin: "2px 0 0", fontSize: 12, color: C.textSub }}>{c.description}</p>}</div>
              </div>
              <Btn variant="danger" size="sm" onClick={() => del(c.id)}><Icon name="trash" size={13} color={C.danger} /></Btn>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
