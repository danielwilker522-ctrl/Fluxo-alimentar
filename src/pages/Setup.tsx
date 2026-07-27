import { useState } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Logo } from "../components/ui";
import { sbFetch } from "../lib/supabase";
import type { ShowToast, AuthUser } from "../types";

export function SetupPage({ user, onCreated, showToast }: { user: AuthUser; onCreated: () => void; showToast: ShowToast }) {
  const [nome, setNome] = useState(""); const [city, setCity] = useState(""); const [saving, setSaving] = useState(false);
  const create = async () => {
    if (!nome) return showToast("Nome obrigatório", "error"); setSaving(true);
    try { await sbFetch("Restaurants", { method: "POST", body: JSON.stringify({ nome, city, user_id: user.id }) }); showToast("Criado!"); onCreated(); } catch (e) { showToast((e as Error).message, "error"); } finally { setSaving(false); }
  };
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}><Logo size="lg" /></div>
        <Card style={{ padding: 32 }}>
          <h2 style={{ margin: "0 0 22px", fontSize: 18, fontWeight: 700, color: C.textMain }}>Criar Restaurante</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Input label="Nome" value={nome} onChange={setNome} placeholder="Ex: Restaurante Boa Mesa" />
            <Input label="Cidade" value={city} onChange={setCity} placeholder="Ex: Luanda" />
            <Btn variant="primary" size="lg" onClick={create} disabled={saving} style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>{saving ? "A criar..." : "Criar Restaurante"}</Btn>
          </div>
        </Card>
      </div>
    </div>
  );
}