import { useServerFn } from "@tanstack/react-start";
import { sendPendingWhatsApp } from "@/lib/whatsapp.functions";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { errorMessage } from "@/lib/format";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/order-status";

export type OrderRow = Tables<"orders"> & {
  order_items: Tables<"order_items">[];
  bills: Pick<Tables<"bills">, "payment_status" | "payment_method" | "public_token" | "bill_number"> | null;
};

const ORDER_SELECT = "*, order_items(*), bills(payment_status, payment_method, public_token, bill_number)";

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function must<R extends { data: unknown; error: { message: string } | null }>(res: R): NonNullable<R["data"]> {
  if (res.error) throw new Error(res.error.message);
  return res.data as NonNullable<R["data"]>;
}

/** Every open order plus everything from today. */
export const liveOrdersQuery = {
  queryKey: ["orders", "live"],
  queryFn: async () =>
    must(
      await supabase
        .from("orders")
        .select(ORDER_SELECT)
        .or(`status.in.(pending,confirmed,preparing,ready,served),created_at.gte."${startOfToday().toISOString()}"`)
        .order("created_at", { ascending: false })
        .limit(400),
    ) as unknown as OrderRow[],
} as const;

export const HISTORY_PAGE = 20;
export const orderHistoryQuery = (page: number) =>
  ({
    queryKey: ["orders", "history", page],
    queryFn: async () =>
      must(
        await supabase
          .from("orders")
          .select(ORDER_SELECT)
          .in("status", ["completed", "cancelled"])
          .order("created_at", { ascending: false })
          .range(page * HISTORY_PAGE, page * HISTORY_PAGE + HISTORY_PAGE - 1),
      ) as unknown as OrderRow[],
  }) as const;

export const tablesQuery = {
  queryKey: ["tables"],
  queryFn: async () => must(await supabase.from("tables").select("*").order("number")),
} as const;

export const staffQuery = {
  queryKey: ["staff"],
  queryFn: async () => must(await supabase.from("staff_members").select("*").order("name")),
} as const;

export const attendanceOpenQuery = {
  queryKey: ["attendance", "open"],
  queryFn: async () => must(await supabase.from("staff_attendance").select("*").is("clock_out", null)),
} as const;

export const waiterRequestsQuery = {
  queryKey: ["waiter-requests"],
  queryFn: async () =>
    must(
      await supabase
        .from("waiter_requests")
        .select("*")
        .or(`status.neq.completed,created_at.gte."${startOfToday().toISOString()}"`)
        .order("created_at", { ascending: false })
        .limit(100),
    ),
} as const;

export const inventoryQuery = {
  queryKey: ["inventory"],
  queryFn: async () => must(await supabase.from("inventory_items").select("*").order("name")),
} as const;

export const settingsQuery = {
  queryKey: ["settings"],
  queryFn: async () => must(await supabase.from("restaurant_settings").select("*").eq("id", 1).single()),
} as const;

export const restaurantQuery = {
  queryKey: ["restaurant"],
  queryFn: async () => must(await supabase.from("restaurants").select("*").eq("id", 1).single()),
} as const;

export const openBillsQuery = {
  queryKey: ["bills", "open"],
  queryFn: async () =>
    must(await supabase.from("bills").select("*").in("payment_status", ["unpaid", "pending", "failed"]).order("created_at", { ascending: false }).limit(100)),
} as const;

export const stockState = (i: { current_stock: number; min_stock: number }) =>
  Number(i.current_stock) <= 0 ? "out" : Number(i.current_stock) <= Number(i.min_stock) ? "low" : "ok";

/** Runs a backend action, shows the result and refreshes the given lists. */
export function useAction<TArgs>(fn: (args: TArgs) => PromiseLike<{ error: { message: string } | null }>, opts: { success?: string | ((args: TArgs) => string); invalidate: string[][] }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (args: TArgs) => {
      const { error } = await fn(args);
      if (error) throw new Error(error.message);
    },
    onSuccess: (_d, args) => {
      const msg = typeof opts.success === "function" ? opts.success(args) : opts.success;
      if (msg) toast.success(msg);
      for (const key of opts.invalidate) void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useOrderStatus() {
  return useAction(
    (a: { id: string; status: OrderStatus; reason?: string }) =>
      supabase.rpc("staff_set_order_status", { _order_id: a.id, _status: a.status, ...(a.reason ? { _reason: a.reason } : {}) }),
    { success: (a) => `Order marked ${ORDER_STATUS_LABEL[a.status].toLowerCase()}`, invalidate: [["orders"], ["tables"], ["inventory"]] },
  );
}

export function useConfirmCash() {
  const sendWhatsApp = useServerFn(sendPendingWhatsApp);
  return useAction(async (billId: string) => {
    const res = await supabase.rpc("staff_confirm_cash_payment", { _bill_id: billId });
    // The paid bill queues the guest's feedback message; send it now.
    if (!res.error) void sendWhatsApp().catch(() => undefined);
    return res;
  }, {
    success: "Payment confirmed. Receipt is ready.",
    invalidate: [["bills"], ["orders"], ["tables"], ["waiter-requests"]],
  });
}

export function downloadFile(name: string, content: Blob | string, type = "text/plain") {
  const blob = typeof content === "string" ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
