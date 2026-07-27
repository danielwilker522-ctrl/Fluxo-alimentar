import { C } from "../theme";
import { Btn } from "./ui";
import { mesaLink, qrImageUrl } from "../lib/supabase";
import type { Restaurant, Mesa, ShowToast } from "../types";

export function QRModal({ mesa, restaurant, onClose, showToast }: { mesa: Mesa; restaurant: Restaurant; onClose: () => void; showToast: ShowToast }) {
  const link = mesaLink(restaurant.id, mesa.table_number);
  const img = qrImageUrl(link, 320);
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); showToast("Link copiado!"); } catch (e) { showToast("Não foi possível copiar", "error"); }
  };
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000000B0", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 28, maxWidth: 360, width: "100%", textAlign: "center" }}>
        <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 18, color: C.textMain }}>Mesa {mesa.table_number}</p>
        <p style={{ margin: "0 0 18px", fontSize: 12, color: C.textSub }}>Código para o cliente escanear</p>
        <div style={{ background: "#fff", borderRadius: 14, padding: 16, display: "inline-block" }}>
          <img src={img} alt={`QR Mesa ${mesa.table_number}`} width={220} height={220} style={{ display: "block" }} />
        </div>
        <p style={{ margin: "16px 0 6px", fontSize: 11, color: C.textMuted, wordBreak: "break-all" }}>{link}</p>
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <Btn variant="dark" size="sm" onClick={copy} style={{ flex: 1, justifyContent: "center" }}>Copiar link</Btn>
          <a href={img} download={`mesa-${mesa.table_number}-qrcode.png`} style={{ flex: 1, textDecoration: "none" }}>
            <Btn variant="primary" icon="download" size="sm" style={{ width: "100%", justifyContent: "center" }}>Baixar</Btn>
          </a>
        </div>
        <Btn variant="ghost" size="sm" onClick={onClose} style={{ marginTop: 12, width: "100%", justifyContent: "center" }}>Fechar</Btn>
      </div>
    </div>
  );
}
