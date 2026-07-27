export const C = {
  bg: "#0B0D12", surface: "#14171D", surface2: "#1F232C", border: "#2A2E38",
  gold: "#D4AF37", orange: "#FF8A00", success: "#22C55E", blue: "#3B82F6",
  purple: "#8B5CF6", danger: "#EF4444", textMain: "#F5F5F5", textSub: "#ADB5BD", textMuted: "#4A5568",
};

export const FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { margin: 0; background: #0B0D12; font-family: 'Inter', sans-serif; }
  input:focus, textarea:focus { outline: none !important; border-color: #D4AF37 !important; box-shadow: 0 0 0 3px #D4AF3720 !important; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.1); } }
  @keyframes slideIn { from { opacity: 0; transform: translateX(100%); } to { opacity: 1; transform: translateX(0); } }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: #14171D; }
  ::-webkit-scrollbar-thumb { background: #2A2E38; border-radius: 4px; }
`;
