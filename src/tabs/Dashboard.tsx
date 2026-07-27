import { useState, useEffect } from "react";
import { C } from "../theme";
import { Icon } from "../components/Icon";
import { Spinner, Card, Badge, StatCard, Topbar } from "../components/ui";
import { sbFetch } from "../lib/supabase";
import type { Restaurant, Order } from "../types";

interface DashboardStats {
  menus: number;
  mesas: number;
  orders: number;
  revenue: number;
  cats: number;
}

interface DashboardTabProps {
  restaurant: Restaurant;
  pendingCount?: number;
  waiterCount?: number;
}

export function DashboardTab({ restaurant, pendingCount, waiterCount }: DashboardTabProps) {
  const [stats, setStats] = useState<DashboardStats>({ menus: 0, mesas: 0, orders: 0, revenue: 0, cats: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!restaurant) return;
    (async () => {
      try {
        const hoje = new Date().toISOString().split("T")[0];
        const [menus, mesas, orders, cats, todayOrders] = await Promise.all([
          sbFetch<{ id: number }[]>(`menu_itens?restaurant_id=eq.${restaurant.id}&select=id`),
          sbFetch<{ id: number }[]>(`mesas?restaurant_id=eq.${restaurant.id}&select=id`),
          sbFetch<Order[]>(`orders?restaurant_id=eq.${restaurant.id}&select=*&order=created_at.desc&limit=5`),
          sbFetch<{ id: number }[]>(`categories?restaurant_id=eq.${restaurant.id}&select=id`),
          sbFetch<{ total: number; status: string }[]>(`orders?restaurant_id=eq.${restaurant.id}&status=eq.completed&created_at=gte.${hoje}T00:00:00&select=total,status`),
        ]);
        const revenue = (todayOrders || []).reduce((s, o) => s + Number(o.total || 0), 0);
        setStats({ menus: menus?.length || 0, mesas: mesas?.length || 0, orders: todayOrders?.length || 0, revenue, cats: cats?.length || 0 });
        setRecentOrders(orders || []);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    })();
  }, [restaurant]);
  const sColor = (s: string) => s === "completed" ? C.success : s === "pending" ? C.orange : s === "cancelled" ? C.danger : C.blue;
  const sLabel = (s: string) => s === "completed" ? "Concluído" : s === "pending" ? "Pendente" : s === "cancelled" ? "Cancelado" : "Em preparação";
  if (loading) return <Spinner />;
  return (
    <div style={{ animation: "fadeIn .4s ease" }}>
      <Topbar title="Dashboard" subtitle="Visão geral — hoje" restaurant={restaurant} pendingCount={pendingCount} waiterCount={waiterCount} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14, marginBottom: 22 }}>
        <StatCard icon="money" label="Receita Hoje" value={`${stats.revenue.toFixed(0)} Kz`} sub="Concluídos hoje" color={C.gold} />
        <StatCard icon="clip" label="Pedidos Hoje" value={stats.orders} sub="Concluídos hoje" color={C.orange} />
        <StatCard icon="food" label="Itens de Menu" value={stats.menus} color={C.success} />
        <StatCard icon="chair" label="Mesas" value={stats.mesas} color={C.blue} />
        <StatCard icon="category" label="Categorias" value={stats.cats} color={C.purple} />
      </div>
      <Card style={{ padding: 22 }}>
        <h3 style={{ margin: "0 0 18px", fontSize: 16, fontWeight: 700, color: C.textMain }}>Pedidos Recentes</h3>
        {recentOrders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "36px 20px" }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: C.surface2, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Icon name="clip" size={22} color={C.textSub} /></div>
            <p style={{ color: C.textSub, fontWeight: 600 }}>Nenhum pedido ainda</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recentOrders.map(o => (
              <div key={o.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 16px", background: C.surface2, borderRadius: 10, border: `1px solid ${o.status === "pending" ? C.orange + "40" : C.border}` }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 700, color: C.textMain, fontSize: 14 }}>{o.customer_name || "Cliente"}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 12, color: C.textSub }}>Mesa {o.table_number} · {new Date(o.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontWeight: 800, color: C.gold, fontSize: 14 }}>{Number(o.total || 0).toFixed(0)} Kz</span>
                  <Badge color={sColor(o.status)}>{sLabel(o.status)}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

