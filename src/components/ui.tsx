import { useState, useEffect } from "react";
import type { CSSProperties } from "react";
import { C } from "../theme";
import { Icon, type IconName } from "./Icon";
import type { Restaurant } from "../types";

interface ToastData {
  msg: string;
  type?: "success" | "error";
  onClose: () => void;
}

export function Spinner() {
  return <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><div style={{ width: 28, height: 28, border: `2px solid ${C.border}`, borderTop: `2px solid ${C.gold}`, borderRadius: "50%", animation: "spin .8s linear infinite" }} /></div>;
}

export function Toast({ msg, type, onClose }: ToastData) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  const bg = type === "error" ? C.danger : C.success;
  return (
    <div style={{ position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)", background: C.surface, border: `1px solid ${bg}50`, color: C.textMain, padding: "14px 24px", borderRadius: 12, fontWeight: 600, fontSize: 14, zIndex: 9999, boxShadow: "0 8px 32px #0008", display: "flex", gap: 10, alignItems: "center" }}>
      <span style={{ color: bg }}>{type === "error" ? "✕" : "✓"}</span> {msg}
    </div>
  );
}

export interface LiveNotification {
  id: number;
  type: "waiter" | "scan";
  mesa: number;
  hora: string;
}

export function LiveNotifications({ notifications, onDismiss }: { notifications: LiveNotification[]; onDismiss: (id: number) => void }) {
  if (notifications.length === 0) return null;
  return (
    <div style={{ position: "fixed", top: 20, right: 20, zIndex: 9998, display: "flex", flexDirection: "column", gap: 10 }}>
      {notifications.map(n => {
        const isWaiter = n.type === "waiter";
        const color = isWaiter ? C.danger : C.blue;
        return (
          <div key={n.id} style={{ background: C.surface, border: `1px solid ${color}50`, borderRadius: 14, padding: "16px 20px", boxShadow: "0 8px 32px #0008", animation: "slideIn .3s ease", minWidth: 280, maxWidth: 340 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: color + "20", border: `1px solid ${color}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon name={isWaiter ? "handBell" : "scan"} size={20} color={color} />
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 14 }}>{isWaiter ? `Mesa ${n.mesa} chamou o atendente!` : `Mesa ${n.mesa} foi escaneada!`}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 12, color: C.textSub }}>{isWaiter ? "Aguarda atendimento" : "Cliente a consultar o menu"} · {n.hora}</p>
                </div>
              </div>
              <button onClick={() => onDismiss(n.id)} style={{ background: "none", border: "none", cursor: "pointer", color: C.textSub, padding: 4 }}>
                <Icon name="x" size={14} color={C.textSub} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface BtnProps {
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  variant?: "primary" | "ghost" | "outline" | "danger" | "success" | "dark" | "blue" | "purple";
  size?: "sm" | "md" | "lg";
  style?: CSSProperties;
  disabled?: boolean;
  icon?: IconName | string;
}

export function Btn({ children, onClick, variant = "primary", size = "md", style = {}, disabled = false, icon }: BtnProps) {
  const sz = { sm: { padding: "7px 12px", fontSize: 12 }, md: { padding: "10px 20px", fontSize: 13 }, lg: { padding: "13px 32px", fontSize: 15 } };
  const vr = {
    primary: { background: `linear-gradient(135deg, ${C.gold}, ${C.orange})`, color: "#0B0D12", fontWeight: 800 },
    ghost: { background: "transparent", color: C.textSub, border: `1px solid ${C.border}` },
    outline: { background: "transparent", color: C.gold, border: `1px solid ${C.gold}` },
    danger: { background: C.danger + "12", color: C.danger, border: `1px solid ${C.danger}30` },
    success: { background: C.success + "15", color: C.success, border: `1px solid ${C.success}30` },
    dark: { background: C.surface2, color: C.textSub, border: `1px solid ${C.border}` },
    blue: { background: C.blue + "20", color: C.blue, border: `1px solid ${C.blue}30` },
    purple: { background: C.purple + "20", color: C.purple, border: `1px solid ${C.purple}30` },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "none", borderRadius: 10, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1, fontFamily: "Inter, sans-serif", transition: "all .15s", ...sz[size], ...vr[variant], ...style }}>
      {icon && <Icon name={icon} size={14} color="currentColor" />}{children}
    </button>
  );
}

export interface InputProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}

export function Input({ label, value, onChange, placeholder, type = "text" }: InputProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1 }}>{label}</label>}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${C.border}`, background: C.surface2, color: C.textMain, fontSize: 14, fontFamily: "Inter, sans-serif", boxSizing: "border-box" }} />
    </div>
  );
}

export function Card({ children, style = {} }: { children?: React.ReactNode; style?: CSSProperties }) {
  return <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, ...style }}>{children}</div>;
}

export function Badge({ children, color = C.gold }: { children?: React.ReactNode; color?: string }) {
  return <span style={{ background: color + "18", color, border: `1px solid ${color}30`, borderRadius: 8, padding: "3px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{children}</span>;
}

export function StatCard({ icon, label, value, sub, color = C.gold }: { icon: IconName | string; label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <Card style={{ padding: 22, animation: "fadeIn .4s ease" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div style={{ flex: 1 }}>
          <p style={{ margin: "0 0 8px", fontSize: 11, fontWeight: 600, color: C.textSub, textTransform: "uppercase", letterSpacing: 1 }}>{label}</p>
          <p style={{ margin: 0, fontSize: 28, fontWeight: 800, color: C.textMain, lineHeight: 1 }}>{value}</p>
          {sub && <p style={{ margin: "6px 0 0", fontSize: 12, color: C.textSub }}>{sub}</p>}
        </div>
        <div style={{ width: 46, height: 46, borderRadius: 12, background: color + "15", border: `1px solid ${color}20`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon name={icon} size={20} color={color} />
        </div>
      </div>
    </Card>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const s = size === "lg" ? { icon: 40, font: 20 } : { icon: 30, font: 16 };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ width: s.icon, height: s.icon, borderRadius: 9, background: `linear-gradient(135deg, ${C.gold}, ${C.orange})`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon name="fork" size={s.icon * 0.52} color="#0B0D12" />
      </div>
      <span style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: s.font, color: C.textMain, letterSpacing: "-0.4px" }}>FoodFlow</span>
    </div>
  );
}

export function RestaurantAvatar({ url, nome, size = 44, borderRadius = "50%" }: { url?: string | null; nome: string; size?: number; borderRadius?: string }) {
  const [error, setError] = useState(false);
  if (url && !error) {
    return (
      <div style={{ width: size, height: size, borderRadius, overflow: "hidden", flexShrink: 0, border: `2px solid ${C.border}`, background: C.surface2 }}>
        <img src={url} alt={nome} onError={() => setError(true)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} />
      </div>
    );
  }
  return (
    <div style={{ width: size, height: size, borderRadius, background: `linear-gradient(135deg, ${C.gold}, ${C.orange})`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <Icon name="fork" size={size * 0.45} color="#0B0D12" />
    </div>
  );
}

export function Topbar({ title, subtitle, restaurant, pendingCount = 0, waiterCount = 0 }: { title: string; subtitle?: string; restaurant?: Restaurant | null; pendingCount?: number; waiterCount?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: C.textMain, letterSpacing: "-0.5px" }}>{title}</h1>
        {subtitle && <p style={{ margin: "4px 0 0", fontSize: 13, color: C.textSub }}>{subtitle}</p>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {waiterCount > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 10, background: C.danger + "15", border: `1px solid ${C.danger}40`, animation: "pulse 1.5s infinite" }}>
            <Icon name="handBell" size={15} color={C.danger} />
            <span style={{ fontSize: 12, fontWeight: 700, color: C.danger }}>{waiterCount} chamada(s)</span>
          </div>
        )}
        <div style={{ position: "relative", width: 38, height: 38, borderRadius: 10, background: C.surface2, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name="bell" size={16} color={pendingCount > 0 ? C.gold : C.textSub} />
          {pendingCount > 0 && <span style={{ position: "absolute", top: -6, right: -6, background: C.danger, color: "#fff", borderRadius: "50%", width: 18, height: 18, fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", animation: "pulse 2s infinite" }}>{pendingCount}</span>}
        </div>
        {restaurant && (
          <div style={{ display: "flex", alignItems: "center", gap: 9, background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 10, padding: "7px 12px" }}>
            <RestaurantAvatar url={restaurant.avata_url} nome={restaurant.nome} size={28} borderRadius="7px" />
            <div>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: C.textMain }}>{restaurant.nome}</p>
              <p style={{ margin: 0, fontSize: 10, color: C.textSub }}>Restaurante</p>
            </div>
            <Icon name="chevron" size={13} color={C.textSub} />
          </div>
        )}
      </div>
    </div>
  );
}
