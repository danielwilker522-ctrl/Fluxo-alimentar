import { useState } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Topbar } from "../components/ui";
import { Icon } from "../components/Icon";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, AuthUser, ShowToast } from "../types";

interface RestaurantForm {
  nome: string; bio: string; city: string; phone: string; email: string;
  avata_url: string; whatsapp: string; instagram: string; facebook: string;
}

export function RestaurantTab({ restaurant, user, showToast, onSaved }: { restaurant: Restaurant | null; user: AuthUser; showToast: ShowToast; onSaved: () => void }) {
  const [form, setForm] = useState<RestaurantForm>({ nome: restaurant?.nome || "", bio: restaurant?.bio || "", city: restaurant?.city || "", phone: restaurant?.phone || "", email: restaurant?.email || "", avata_url: restaurant?.avata_url || "", whatsapp: restaurant?.whatsapp || "", instagram: restaurant?.instagram || "", facebook: restaurant?.facebook || "" });
  const [saving, setSaving] = useState(false);
  const f = (k: keyof RestaurantForm) => (v: string) => setForm(p => ({ ...p, [k]: v }));
  const save = async () => {
    setSaving(true);
    try {
      if (restaurant) await sbFetch(`Restaurants?id=eq.${restaurant.id}`, { method: "PATCH", body: JSON.stringify(form) });
      else await sbFetch("Restaurants", { method: "POST", body: JSON.stringify({ ...form, user_id: user.id }) });
      showToast("Guardado!"); onSaved();
    } catch (e) { showToast((e as Error).message, "error"); } finally { setSaving(false); }
  };
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Restaurante" subtitle="Configurações e informações" restaurant={restaurant} />
      <Card style={{ padding: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24, paddingBottom: 22, borderBottom: `1px solid ${C.border}` }}>
          <div style={{ width: 72, height: 72, borderRadius: 16, overflow: "hidden", border: `2px solid ${C.border}`, flexShrink: 0, background: C.surface2 }}>
            {form.avata_url ? <img src={form.avata_url} alt="logo" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} onError={e => (e.target as HTMLImageElement).style.display = "none"} /> : <div style={{ width: "100%", height: "100%", background: `linear-gradient(135deg, ${C.gold}, ${C.orange})`, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="fork" size={30} color="#0B0D12" /></div>}
          </div>
          <div><h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.textMain }}>{form.nome || "Nome do Restaurante"}</h2><p style={{ margin: "4px 0 0", fontSize: 13, color: C.textSub }}>{form.city}</p></div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <Input label="Nome" value={form.nome} onChange={f("nome")} placeholder="Nome do restaurante" />
          <Input label="Cidade" value={form.city} onChange={f("city")} placeholder="Ex: Luanda" />
          <Input label="Telefone" value={form.phone} onChange={f("phone")} placeholder="+244 ..." />
          <Input label="Email" value={form.email} onChange={f("email")} placeholder="email@restaurante.com" type="email" />
          <Input label="WhatsApp" value={form.whatsapp} onChange={f("whatsapp")} placeholder="244999999999" />
          <Input label="Instagram (@usuario)" value={form.instagram} onChange={f("instagram")} placeholder="@meurestaurante" />
          <div style={{ gridColumn: "1/-1" }}><Input label="Facebook (URL)" value={form.facebook} onChange={f("facebook")} placeholder="https://facebook.com/..." /></div>
          <div style={{ gridColumn: "1/-1" }}>
            <Input label="URL do Logótipo" value={form.avata_url} onChange={f("avata_url")} placeholder="https://..." />
            {form.avata_url && (
              <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 60, height: 60, borderRadius: 12, overflow: "hidden", border: `1px solid ${C.border}`, background: C.surface2 }}>
                  <img src={form.avata_url} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} onError={e => (e.target as HTMLImageElement).style.display = "none"} />
                </div>
                <p style={{ fontSize: 12, color: C.textSub }}>Pré-visualização do logótipo</p>
              </div>
            )}
          </div>
          <div style={{ gridColumn: "1/-1" }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>Bio / Descrição</label>
            <textarea value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} placeholder="Descreva o seu restaurante..." style={{ width: "100%", padding: 12, borderRadius: 10, border: `1.5px solid ${C.border}`, background: C.surface2, color: C.textMain, fontSize: 14, fontFamily: "Inter, sans-serif", resize: "vertical", minHeight: 90, boxSizing: "border-box" }} />
          </div>
        </div>
        <Btn variant="primary" onClick={save} disabled={saving} style={{ marginTop: 20 }}>{saving ? "A guardar..." : "Guardar Alterações"}</Btn>
      </Card>
    </div>
  );
}
