import { useState, useEffect, useCallback } from "react";
import { C, FONTS } from "./theme";
import { Spinner, Toast, LiveNotifications, type LiveNotification } from "./components/ui";
import { Sidebar, type TabId } from "./components/Sidebar";
import { sbFetch, sbMe, setSbToken } from "./lib/supabase";
import { executarArquivoAutomatico } from "./lib/archive";
import { AuthPage } from "./pages/Auth";
import { SetupPage } from "./pages/Setup";
import { DashboardTab } from "./tabs/Dashboard";
import { MenuTab } from "./tabs/Menu";
import { CategoriesTab } from "./tabs/Categories";
import { MesasTab } from "./tabs/Mesas";
import { OrdersTab } from "./tabs/Orders";
import { WaitersTab } from "./tabs/Waiters";
import { StaffTab } from "./tabs/Staff";
import { ReservasTab } from "./tabs/Reservas";
import { BillingTab } from "./tabs/BillingTab";
import { RelatoriosTab } from "./tabs/Relatorios";
import { ArquivoPedidosTab } from "./tabs/ArquivoPedidos";
import { ArquivoRelatoriosTab } from "./tabs/ArquivoRelatorios";
import { RestaurantTab } from "./tabs/Restaurant";
import type { AuthUser, Restaurant, Mesa, ChamadaGarcom } from "./types";

interface ToastState {
  msg: string;
  type?: "success" | "error";
  key: number;
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [tab, setTab] = useState<TabId>("dashboard");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [waiterCount, setWaiterCount] = useState(0);
  const [liveNotifications, setLiveNotifications] = useState<LiveNotification[]>([]);
  const prevScansRef = useState<Record<number, string>>({})[0];
  const prevWaiterIdsRef = useState<Set<number>>(new Set())[0];

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => setToast({ msg, type, key: Date.now() }), []);

  const checkMesaScans = useCallback(async (rest: Restaurant | null) => {
    if (!rest) return;
    try {
      const mesas = await sbFetch<Mesa[]>(`mesas?restaurant_id=eq.${rest.id}&select=id,table_number,last_scan&last_scan=not.is.null`);
      if (!mesas) return;
      for (const m of mesas) {
        if (!m.last_scan) continue;
        const prev = prevScansRef[m.id];
        if (prev !== m.last_scan) {
          prevScansRef[m.id] = m.last_scan;
          if (prev !== undefined) {
            const hora = new Date(m.last_scan).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
            const id = Date.now() + Math.random();
            setLiveNotifications(n => [...n, { id, type: "scan", mesa: m.table_number, hora }]);
            setTimeout(() => setLiveNotifications(n => n.filter(x => x.id !== id)), 8000);
          }
        }
      }
    } catch (e) { console.error(e); }
  }, []);

  const checkWaiterCalls = useCallback(async (rest: Restaurant | null) => {
    if (!rest) return;
    try {
      const calls = await sbFetch<ChamadaGarcom[]>(`chamadas_garcom?restaurant_id=eq.${rest.id}&status=eq.pendente&select=*&order=created_at.desc`);
      setWaiterCount((calls || []).length);
      for (const c of calls || []) {
        if (!prevWaiterIdsRef.has(c.id)) {
          prevWaiterIdsRef.add(c.id);
          const hora = new Date(c.created_at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
          const id = Date.now() + Math.random();
          setLiveNotifications(n => [...n, { id, type: "waiter", mesa: c.table_number, hora }]);
          setTimeout(() => setLiveNotifications(n => n.filter(x => x.id !== id)), 10000);
        }
      }
    } catch (e) { console.error(e); }
  }, []);

  const loadRestaurant = useCallback(async (u: AuthUser | null) => {
    if (!u) return;
    try {
      const r = await sbFetch<Restaurant[]>(`Restaurants?user_id=eq.${u.id}&select=*&limit=1`);
      setRestaurant(r?.[0] || null);
      if (r?.[0]) {
        await executarArquivoAutomatico(r[0].id);
        await checkMesaScans(r[0]);
        await checkWaiterCalls(r[0]);
      }
    } catch (e) { console.error(e); }
  }, [checkMesaScans, checkWaiterCalls]);

  const handleLogin = async (token: string, u: AuthUser) => {
    setSbToken(token); setUser(u);
    try { localStorage.setItem("ff_token", token); } catch { /* ignore */ }
    await loadRestaurant(u);
  };
  const handleLogout = () => {
    setSbToken(null); setUser(null); setRestaurant(null); setPendingCount(0); setWaiterCount(0);
    try { localStorage.removeItem("ff_token"); } catch { /* ignore */ }
  };

  useEffect(() => {
    (async () => {
      try {
        const t = localStorage.getItem("ff_token");
        if (t) {
          setSbToken(t);
          const u = await sbMe(t);
          if (u?.id) { setUser(u); await loadRestaurant(u); }
          else { setSbToken(null); localStorage.removeItem("ff_token"); }
        }
      } catch { /* ignore */ } finally { setLoading(false); }
    })();
  }, [loadRestaurant]);

  useEffect(() => {
    if (!restaurant) return;
    const i = setInterval(() => { checkMesaScans(restaurant); checkWaiterCalls(restaurant); }, 8000);
    return () => clearInterval(i);
  }, [restaurant, checkMesaScans, checkWaiterCalls]);

  if (loading) return <><style>{FONTS}</style><div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}><Spinner /></div></>;
  if (!user) return <><style>{FONTS}</style><AuthPage onLogin={handleLogin} showToast={showToast} />{toast && <Toast key={toast.key} msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}</>;
  if (!restaurant) return <><style>{FONTS}</style><SetupPage user={user} onCreated={() => loadRestaurant(user)} showToast={showToast} />{toast && <Toast key={toast.key} msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}</>;

  return (
    <>
      <style>{FONTS}</style>
      <div style={{ fontFamily: "Inter, sans-serif", background: C.bg, minHeight: "100vh", color: C.textMain }}>
        <Sidebar tab={tab} setTab={setTab} restaurant={restaurant} onLogout={handleLogout} pendingCount={pendingCount} waiterCount={waiterCount} />
        <main style={{ marginLeft: 210, padding: "32px 36px", minHeight: "100vh" }}>
          {tab === "dashboard" && <DashboardTab restaurant={restaurant} pendingCount={pendingCount} waiterCount={waiterCount} />}
          {tab === "menu" && <MenuTab restaurant={restaurant} showToast={showToast} />}
          {tab === "categories" && <CategoriesTab restaurant={restaurant} showToast={showToast} />}
          {tab === "mesas" && <MesasTab restaurant={restaurant} showToast={showToast} />}
          {tab === "orders" && <OrdersTab restaurant={restaurant} showToast={showToast} onPendingCount={setPendingCount} />}
          {tab === "waiters" && <WaitersTab restaurant={restaurant} showToast={showToast} onCountChange={setWaiterCount} />}
          {tab === "staff" && <StaffTab restaurant={restaurant} showToast={showToast} />}
          {tab === "reservas" && <ReservasTab restaurant={restaurant} showToast={showToast} />}
          {tab === "billing" && <BillingTab restaurant={restaurant} showToast={showToast} />}
          {tab === "relatorios" && <RelatoriosTab restaurant={restaurant} showToast={showToast} />}
          {tab === "arquivo-pedidos" && <ArquivoPedidosTab restaurant={restaurant} showToast={showToast} />}
          {tab === "arquivo-relatorios" && <ArquivoRelatoriosTab restaurant={restaurant} showToast={showToast} />}
          {tab === "restaurant" && <RestaurantTab restaurant={restaurant} user={user} showToast={showToast} onSaved={() => loadRestaurant(user)} />}
        </main>
        <LiveNotifications notifications={liveNotifications} onDismiss={id => setLiveNotifications(n => n.filter(x => x.id !== id))} />
        {toast && <Toast key={toast.key} msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      </div>
    </>
  );
}
