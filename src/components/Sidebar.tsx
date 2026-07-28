import { C } from "../theme";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./ui";
import type { Restaurant } from "../types";

export type TabId =
  | "dashboard" | "menu" | "categories" | "mesas" | "orders" | "waiters"
  | "staff" | "reservas" | "billing" | "relatorios" | "arquivo-pedidos" | "arquivo-relatorios" | "restaurant";

interface SidebarLink {
  id: TabId;
  icon: IconName | string;
  label: string;
  badge?: number;
}

export interface SidebarProps {
  tab: TabId;
  setTab: (t: TabId) => void;
  restaurant?: Restaurant | null;
  onLogout: () => void;
  pendingCount?: number;
  waiterCount?: number;
}

export function Sidebar({ tab, setTab, restaurant, onLogout, pendingCount = 0, waiterCount = 0 }: SidebarProps) {
  const links: SidebarLink[] = [
    { id: "dashboard", icon: "dashboard", label: "Dashboard" },
    { id: "menu", icon: "food", label: "Menu" },
    { id: "categories", icon: "category", label: "Categorias" },
    { id: "mesas", icon: "chair", label: "Mesas" },
    { id: "orders", icon: "orders", label: "Pedidos", badge: pendingCount },
    { id: "waiters", icon: "handBell", label: "Chamadas", badge: waiterCount },
    { id: "staff", icon: "users", label: "Funcionários" },
    { id: "reservas", icon: "clock", label: "Reservas" },
    { id: "billing", icon: "tag", label: "Plano & Faturação" },
    { id: "relatorios", icon: "report", label: "Relatórios" },
    { id: "arquivo-pedidos", icon: "folder", label: "Arquivo Pedidos" },
    { id: "arquivo-relatorios", icon: "folder", label: "Arquivo Relatórios" },
    { id: "restaurant", icon: "restaurant", label: "Restaurante" },
  ];
  return (
    <div style={{ width: 210, minHeight: "100vh", background: C.surface, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", position: "fixed", top: 0, left: 0, zIndex: 50 }}>
      <div style={{ padding: "22px 18px 18px" }}>
        <Logo />
        {restaurant && <p style={{ margin: "8px 0 0", fontSize: 12, color: C.textSub, paddingLeft: 2 }}>{restaurant.nome}</p>}
      </div>
      <div style={{ borderTop: `1px solid ${C.border}`, padding: "12px 10px", flex: 1, overflowY: "auto" }}>
        {links.map(l => {
          const active = tab === l.id;
          const isUrgent = l.id === "waiters" && (l.badge ?? 0) > 0;
          const isArchive = l.id.startsWith("arquivo");
          return (
            <button key={l.id} onClick={() => setTab(l.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, border: "none", background: active ? C.gold + "18" : isUrgent ? C.danger + "10" : "transparent", color: active ? C.gold : isUrgent ? C.danger : isArchive ? C.purple : C.textSub, fontWeight: active ? 700 : 500, fontSize: 13, cursor: "pointer", fontFamily: "Inter, sans-serif", marginBottom: 2, textAlign: "left", borderLeft: active ? `3px solid ${C.gold}` : "3px solid transparent", transition: "all .15s", justifyContent: "space-between" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}><Icon name={l.icon} size={16} color={active ? C.gold : isUrgent ? C.danger : isArchive ? C.purple : C.textSub} />{l.label}</span>
              {(l.badge ?? 0) > 0 && <span style={{ background: C.danger, color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", animation: isUrgent ? "pulse 1.5s infinite" : "none" }}>{l.badge}</span>}
            </button>
          );
        })}
      </div>
      <div style={{ padding: "14px 10px", borderTop: `1px solid ${C.border}` }}>
        <button onClick={onLogout} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, border: "none", background: "transparent", color: C.textSub, fontWeight: 500, fontSize: 13, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>
          <Icon name="logout" size={16} color="currentColor" />Sair
        </button>
      </div>
    </div>
  );
}
