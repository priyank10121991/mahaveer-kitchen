export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready", "served", "completed", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  served: "Served",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Same rules the backend enforces. */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served", "cancelled"],
  served: ["completed"],
  completed: [],
  cancelled: [],
};

export const canTransition = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);

/** Only confirmed orders reach the kitchen. */
export const KITCHEN_STATUSES: OrderStatus[] = ["confirmed", "preparing", "ready", "served", "completed"];
export const isInKitchenQueue = (s: OrderStatus) => KITCHEN_STATUSES.includes(s);

export const TRACK_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Order placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "preparing", label: "Preparing" },
  { status: "ready", label: "Ready" },
  { status: "served", label: "Served" },
];

/** Index of the furthest step reached on the customer's timeline. */
export function trackIndex(status: OrderStatus) {
  if (status === "completed") return TRACK_STEPS.length - 1;
  return TRACK_STEPS.findIndex((s) => s.status === status);
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  online: "Pay online",
  cash_counter: "Cash at counter",
  cash_waiter: "Cash to waiter",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: "Unpaid",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const TABLE_STATUS_LABEL: Record<string, string> = {
  available: "Available",
  occupied: "Occupied",
  order_pending: "Order pending",
  food_preparing: "Food preparing",
  bill_requested: "Bill requested",
  payment_pending: "Payment pending",
  cleaning: "Cleaning",
};

export const WAITER_REQUEST_LABEL: Record<string, string> = {
  assistance: "Need assistance",
  water: "Need water",
  extra_plates: "Extra plates",
  cutlery: "Cutlery",
  menu_help: "Menu assistance",
  request_bill: "Bill requested",
  other: "Other",
};

export const WAITER_STATUS_LABEL: Record<string, string> = {
  new: "New",
  accepted: "Accepted",
  in_progress: "In progress",
  completed: "Completed",
};
