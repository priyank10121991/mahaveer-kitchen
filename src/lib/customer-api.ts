import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { OrderStatus } from "@/lib/order-status";
import type { CartLine } from "@/lib/cart";

export type TableContext = {
  table_number: number;
  restaurant_name: string;
  is_open: boolean;
  ordering_enabled: boolean;
  tax_percent: number;
  service_charge_percent: number;
  cash_enabled: boolean;
  online_payment_enabled: boolean;
  whatsapp_updates?: boolean;
  wifi: { ssid: string; password: string } | null;
  active_orders: { token: string; order_number: number; status: OrderStatus; total: number; created_at: string }[];
  open_bill_token: string | null;
  open_requests: { id: string; type: string; status: string; created_at: string }[];
};

export type OrderLine = {
  name: string;
  variant_name: string | null;
  addons: { name: string; price: number }[];
  unit_price: number;
  quantity: number;
  notes?: string | null;
};

export type CustomerOrder = {
  order_number: number;
  token: string;
  table_number: number;
  status: OrderStatus;
  payment_preference: string;
  subtotal: number;
  tax_amount: number;
  service_charge: number;
  total: number;
  notes: string | null;
  est_minutes: number;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
  bill_token: string | null;
  bill_status: string | null;
  items: OrderLine[];
  history: { status: OrderStatus; note: string | null; created_at: string }[];
};

export type CustomerBill = {
  bill_number: number;
  token: string;
  table_number: number;
  subtotal: number;
  tax_amount: number;
  service_charge: number;
  discount: number;
  total: number;
  payment_status: "unpaid" | "pending" | "paid" | "failed" | "refunded";
  payment_method: string | null;
  paid_at: string | null;
  created_at: string;
  tax_percent: number;
  service_charge_percent: number;
  cash_enabled: boolean;
  online_payment_enabled: boolean;
  google_review_url: string;
  restaurant: { name: string; tagline: string; address: string; phone: string; email: string; gstin: string };
  transaction_reference: string | null;
  feedback_submitted: boolean;
  orders: { order_number: number; status: OrderStatus; items: OrderLine[] }[];
};

export type MenuCategory = Tables<"menu_categories">;
export type MenuItem = Tables<"menu_items"> & {
  menu_item_variants: Tables<"menu_item_variants">[];
  menu_addons: Tables<"menu_addons">[];
};

function unwrap<T>(res: { data: unknown; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function fetchMenu() {
  const [cats, items] = await Promise.all([
    supabase.from("menu_categories").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("menu_items").select("*, menu_item_variants(*), menu_addons(*)").order("sort_order"),
  ]);
  if (cats.error) throw new Error(cats.error.message);
  if (items.error) throw new Error(items.error.message);
  return { categories: cats.data as MenuCategory[], items: items.data as MenuItem[] };
}

export const menuQuery = { queryKey: ["public-menu"], queryFn: fetchMenu, staleTime: 30_000 } as const;

export const getTableContext = async (token: string) =>
  unwrap<TableContext | null>(await supabase.rpc("get_table_context", { _token: token }));

export async function placeOrder(token: string, lines: CartLine[], paymentPreference: string, notes: string) {
  const items = lines.map((l) => ({
    menu_item_id: l.menuItemId,
    variant_id: l.variantId,
    addon_ids: l.addonIds,
    quantity: l.quantity,
    notes: l.notes,
  }));
  return unwrap<{ order_token: string; order_number: number }>(
    await supabase.rpc("place_order", { _token: token, _items: items, _payment_preference: paymentPreference, _notes: notes }),
  );
}

export async function attachOrderPhone(orderToken: string, phone: string) {
  unwrap<null>(await supabase.rpc("attach_order_phone", { _order_token: orderToken, _phone: phone }));
}

export const getOrder = async (token: string) => unwrap<CustomerOrder | null>(await supabase.rpc("get_order", { _token: token }));

export const callWaiter = async (token: string, type: string, note: string) =>
  unwrap<{ id: string; duplicate: boolean }>(await supabase.rpc("call_waiter", { _token: token, _type: type, _note: note }));

export const requestBill = async (tableToken: string) =>
  unwrap<{ bill_token: string }>(await supabase.rpc("request_bill", { _token: tableToken }));

export const requestBillByOrder = async (orderToken: string) =>
  unwrap<{ bill_token: string }>(await supabase.rpc("request_bill_by_order", { _order_token: orderToken }));

export const getBill = async (token: string) => unwrap<CustomerBill | null>(await supabase.rpc("get_bill", { _token: token }));

export async function chooseBillPayment(token: string, method: string) {
  unwrap<null>(await supabase.rpc("choose_bill_payment", { _token: token, _method: method }));
}

export const submitFeedback = async (
  billToken: string,
  r: { overall: number; food: number; service: number; ambience: number; comment: string },
) =>
  unwrap<{ google_review_url: string }>(
    await supabase.rpc("submit_feedback", {
      _bill_token: billToken,
      _overall: r.overall,
      _food: r.food,
      _service: r.service,
      _ambience: r.ambience,
      _comment: r.comment,
    }),
  );

const TABLE_TOKEN_KEY = "mk-table-token";
export const rememberTableToken = (token: string) => window.localStorage.setItem(TABLE_TOKEN_KEY, token);
export const recallTableToken = () => window.localStorage.getItem(TABLE_TOKEN_KEY);
