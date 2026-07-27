export function getInicioSemana(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}
export function getFimSemana(inicio: string): string {
  const d = new Date(inicio + "T12:00:00");
  d.setDate(d.getDate() + 6);
  return d.toISOString().split("T")[0];
}
export function getSemanaLabel(inicio: string, fim: string): string {
  const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" });
  return `Semana ${fmt(inicio)} — ${fmt(fim)}`;
}
export function getDiaLabel(data: string): string {
  return new Date(data + "T12:00:00").toLocaleDateString("pt-PT", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
}
export function getMesLabel(data: string): string {
  const label = new Date(data + "T12:00:00").toLocaleDateString("pt-PT", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}
export function getFimDia(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
