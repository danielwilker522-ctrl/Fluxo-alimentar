// ── Tipos partilhados por toda a aplicação ──────────────────────────────────
// Refletem as tabelas do Supabase (schema "public").

export interface Restaurant {
  id: number;
  user_id: string;
  nome: string;
  bio?: string | null;
  avata_url?: string | null; // nome real da coluna no Supabase (contém este erro ortográfico de origem)
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  created_at: string;
  primary_color?: string | null;
  status: "pending" | "active" | "rejected" | string;
  plano?: string | null;
  aprovado_em?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  whatsapp?: string | null;
}

export interface AuthUser {
  id: string;
  email?: string;
  [key: string]: unknown;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  created_at: string;
  restaurant_id: number;
}

export interface MenuItem {
  id: number;
  created_at: string;
  name: string;
  description?: string | null;
  price: number;
  category?: string | null;
  image_url?: string | null;
  available: boolean;
  restaurant_id: number;
}

export type MesaStatus = "free" | "occupied" | "reserved";

export interface Mesa {
  id: number;
  created_at: string;
  table_number: number;
  capacity: number;
  status: MesaStatus;
  restaurant_id: number;
  last_scan?: string | null;
}

export type OrderStatus = "recebido" | "preparando" | "pronto" | "cancelado" | string;

export interface OrderItemSnapshot {
  item_name: string;
  quantity: number;
  unit_price?: number;
  subtotal?: number;
}

export interface Order {
  id: number;
  created_at: string;
  customer_name?: string | null;
  table_number: number;
  total: number;
  status: OrderStatus;
  restaurant_id: number;
  payment_method?: "cash" | "card" | string | null;
  payment_status?: string | null;
  observacoes?: string | null;
  itens?: OrderItemSnapshot[];
  comanda_id?: number | null;
}

export interface OrderItemRow {
  id: number;
  created_at: string;
  order_id: number;
  item_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  restaurant_id: number;
}

export type ChamadaStatus = "pendente" | "atendido";

export interface ChamadaGarcom {
  id: number;
  created_at: string;
  restaurant_id: number;
  table_number: number;
  status: ChamadaStatus;
}

export interface Profile {
  id: number;
  created_at: string;
  full_name?: string | null;
  role: "admin" | "dono" | string;
  phone?: string | null;
  email: string;
}

export interface Plano {
  id: number;
  created_at: string;
  nome: string;
  preco: number;
  limite_produtos?: number | null;
  limite_funcionarios?: number | null;
  limite_mesas?: number | null;
  tem_delivery?: boolean;
  tem_qrcode?: boolean;
  tem_relatorios?: boolean;
  tem_api?: boolean;
  tem_reservas?: boolean;
}

export interface Subscricao {
  id: number;
  created_at: string;
  restaurant_id: number;
  plano_id: number;
  status: string;
  data_inicio?: string | null;
  proximo_pagamento?: string | null;
  valor?: number | null;
  ciclo?: string | null;
}

export interface Fatura {
  id: number;
  created_at: string;
  restaurant_id: number;
  plano_nome: string;
  valor: number;
  estado: "pendente" | "pago" | "atrasado" | string;
  data_pagamento?: string | null;
}

export interface RelatorioDiario {
  id: number;
  created_at: string;
  restaurant_id: number;
  data_relatorio: string;
  total_pedidos: number;
  total_vendas: number;
  pedidos?: Order[];
  arquivado?: boolean;
}

export interface ArquivoPedidoDiario {
  id: number;
  created_at: string;
  restaurant_id: number;
  data_arquivo: string;
  dia_label: string;
  semana_inicio: string;
  semana_label: string;
  total_pedidos: number;
  total_vendas: number;
  pedidos: Order[];
}

export interface ArquivoRelatorioSemanal {
  id: number;
  created_at: string;
  restaurant_id: number;
  semana_inicio: string;
  semana_fim?: string;
  semana_label: string;
  total_pedidos: number;
  total_vendas: number;
  relatorios: RelatorioDiario[];
}

// ── Novo: funcionários ───────────────────────────────────────────────────────
export type FuncionarioCargo = "gerente" | "garcom" | "cozinha" | "caixa" | "outro";

export interface Funcionario {
  id: number;
  created_at: string;
  restaurant_id: number;
  nome: string;
  cargo: FuncionarioCargo | string;
  telefone?: string | null;
  email?: string | null;
  ativo: boolean;
}

// ── Novo: reservas ───────────────────────────────────────────────────────────
export type ReservaStatus = "pendente" | "confirmada" | "cancelada" | "concluida";

export interface Reserva {
  id: number;
  created_at: string;
  restaurant_id: number;
  cliente_nome: string;
  telefone?: string | null;
  data_reserva: string; // YYYY-MM-DD
  hora_reserva: string; // HH:MM
  num_pessoas: number;
  mesa_id?: number | null;
  status: ReservaStatus;
  observacoes?: string | null;
}

// ── Novo: comandas (conta aberta por mesa) ───────────────────────────────────
export type ComandaStatus = "aberta" | "fechada";

export interface Comanda {
  id: number;
  created_at: string;
  restaurant_id: number;
  table_number: number;
  cliente_nome: string;
  status: ComandaStatus;
  total: number;
  fechada_em?: string | null;
}

// ── Props comuns a quase todos os separadores do dashboard ──────────────────
export type ShowToast = (msg: string, type?: "success" | "error") => void;

export interface TabProps {
  restaurant: Restaurant;
  showToast: ShowToast;
}
