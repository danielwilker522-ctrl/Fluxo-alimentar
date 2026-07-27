import { useState } from "react";
import { C } from "../theme";
import { Btn, Card, Input, Logo } from "../components/ui";
import { sbAuth } from "../lib/supabase";
import type { ShowToast, AuthUser } from "../types";

export function AuthPage({ onLogin, showToast }: { onLogin: (token: string, user: AuthUser) => void; showToast: ShowToast }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [name, setName] = useState(""); const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!email || !password) return showToast("Preencha todos os campos", "error");
    setLoading(true);
    try {
      if (mode === "login") { const d = await sbAuth("token?grant_type=password", { email, password }); onLogin(d.access_token, d.user); }
      else { await sbAuth("signup", { email, password, data: { full_name: name } }); showToast("Conta criada! Verifique o email."); setMode("login"); }
    } catch (e) { showToast((e as Error).message, "error"); } finally { setLoading(false); }
  };
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 30% 50%, ${C.gold}07, transparent 60%)`, pointerEvents: "none" }} />
      <div style={{ width: "100%", maxWidth: 400, position: "relative" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}><Logo size="lg" /><p style={{ margin: "10px 0 0", color: C.textSub, fontSize: 14 }}>Plataforma de gestão para restaurantes</p></div>
        <Card style={{ padding: 32 }}>
          <h2 style={{ margin: "0 0 22px", fontSize: 18, fontWeight: 700, color: C.textMain }}>{mode === "login" ? "Bem-vindo de volta" : "Criar conta"}</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "register" && <Input label="Nome completo" value={name} onChange={setName} placeholder="O seu nome" />}
            <Input label="Email" value={email} onChange={setEmail} placeholder="email@exemplo.com" type="email" />
            <Input label="Senha" value={password} onChange={setPassword} placeholder="••••••••" type="password" />
            <Btn variant="primary" size="lg" onClick={submit} disabled={loading} style={{ width: "100%", justifyContent: "center", marginTop: 6 }}>{loading ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"}</Btn>
          </div>
          <p style={{ textAlign: "center", marginTop: 18, fontSize: 13, color: C.textSub }}>
            {mode === "login" ? "Não tem conta? " : "Já tem conta? "}
            <button onClick={() => setMode(mode === "login" ? "register" : "login")} style={{ color: C.gold, fontWeight: 700, background: "none", border: "none", cursor: "pointer", fontFamily: "Inter, sans-serif" }}>{mode === "login" ? "Registar" : "Entrar"}</button>
          </p>
        </Card>
      </div>
    </div>
  );
}
