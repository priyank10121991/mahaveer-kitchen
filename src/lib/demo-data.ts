import type { OrderStatus } from "@/lib/order-status";

export const DEMO_VIEW_IDS = [
  "overview",
  "orders",
  "tables",
  "kitchen",
  "waiter",
  "menu",
  "inventory",
  "staff",
  "payments",
  "reports",
  "reviews",
  "settings",
] as const;

export type DemoViewId = (typeof DEMO_VIEW_IDS)[number];

export function isDemoView(value: string | undefined): value is DemoViewId {
  return DEMO_VIEW_IDS.some((id) => id === value);
}

export type DemoOrder = {
  number: number;
  table: number;
  time: string;
  status: OrderStatus;
  items: { quantity: number; name: string }[];
  total: number;
};

export const demoOrders: DemoOrder[] = [
  {
    number: 1248,
    table: 4,
    time: "12:42 PM",
    status: "pending",
    items: [
      { quantity: 1, name: "Paneer Butter Masala" },
      { quantity: 2, name: "Butter Naan" },
    ],
    total: 620,
  },
  {
    number: 1247,
    table: 8,
    time: "12:36 PM",
    status: "preparing",
    items: [
      { quantity: 2, name: "Veg Hakka Noodles" },
      { quantity: 1, name: "Manchurian Gravy" },
    ],
    total: 540,
  },
  {
    number: 1246,
    table: 2,
    time: "12:28 PM",
    status: "ready",
    items: [
      { quantity: 1, name: "Masala Dosa" },
      { quantity: 2, name: "Filter Coffee" },
    ],
    total: 350,
  },
  {
    number: 1245,
    table: 11,
    time: "12:17 PM",
    status: "served",
    items: [
      { quantity: 1, name: "Dal Makhani" },
      { quantity: 1, name: "Jeera Rice" },
      { quantity: 3, name: "Tandoori Roti" },
    ],
    total: 690,
  },
  {
    number: 1244,
    table: 6,
    time: "12:04 PM",
    status: "completed",
    items: [
      { quantity: 2, name: "Veg Biryani" },
      { quantity: 1, name: "Gulab Jamun" },
    ],
    total: 610,
  },
  {
    number: 1243,
    table: 5,
    time: "11:58 AM",
    status: "confirmed",
    items: [
      { quantity: 1, name: "Kadhai Paneer" },
      { quantity: 2, name: "Tandoori Roti" },
    ],
    total: 480,
  },
];

export const demoTables = [
  "available",
  "occupied",
  "available",
  "order_pending",
  "available",
  "occupied",
  "food_preparing",
  "food_preparing",
  "available",
  "occupied",
  "bill_requested",
  "available",
  "cleaning",
  "occupied",
  "available",
] as const;

export const demoInventory = [
  { name: "Paneer", sku: "DAI-001", current: 2, min: 5, unit: "kg", supplier: "Sample Dairy" },
  { name: "Tomatoes", sku: "VEG-004", current: 4, min: 8, unit: "kg", supplier: "Sample Farms" },
  {
    name: "Basmati rice",
    sku: "GRO-002",
    current: 18,
    min: 10,
    unit: "kg",
    supplier: "Sample Traders",
  },
  {
    name: "Cooking cream",
    sku: "DAI-006",
    current: 0,
    min: 3,
    unit: "L",
    supplier: "Sample Dairy",
  },
  {
    name: "Refined flour",
    sku: "GRO-009",
    current: 12,
    min: 6,
    unit: "kg",
    supplier: "Sample Traders",
  },
];

export const demoReviews = [
  { table: 6, rating: 5, text: "Fresh food, quick service and the QR ordering was very easy." },
  { table: 11, rating: 4, text: "Loved the dal makhani. We would happily visit again." },
  { table: 2, rating: 5, text: "The dosa was crisp and the staff were very polite." },
];

export const demoMenu = [
  {
    name: "Paneer Butter Masala",
    category: "Main Course",
    description: "Cottage cheese in a rich tomato and butter gravy.",
    price: 320,
    available: true,
  },
  {
    name: "Veg Hakka Noodles",
    category: "Chinese",
    description: "Wok-tossed noodles with garden vegetables.",
    price: 240,
    available: true,
  },
  {
    name: "Masala Dosa",
    category: "South Indian",
    description: "Crisp dosa with a spiced potato filling.",
    price: 180,
    available: true,
  },
  {
    name: "Dal Makhani",
    category: "Main Course",
    description: "Slow-cooked black lentils finished with cream.",
    price: 260,
    available: true,
  },
  {
    name: "Veg Biryani",
    category: "Rice",
    description: "Fragrant basmati rice with vegetables and spices.",
    price: 250,
    available: false,
  },
  {
    name: "Gulab Jamun",
    category: "Desserts",
    description: "Warm milk dumplings in cardamom syrup.",
    price: 120,
    available: true,
  },
];

export const demoBills = [
  { number: 892, table: 6, total: 610, method: "online", status: "paid", time: "12:38 PM" },
  {
    number: 891,
    table: 3,
    total: 980,
    method: "cash_counter",
    status: "pending",
    time: "12:31 PM",
  },
  { number: 890, table: 9, total: 740, method: "online", status: "paid", time: "12:12 PM" },
  { number: 889, table: 11, total: 690, method: "cash_waiter", status: "unpaid", time: "11:54 AM" },
  { number: 888, table: 1, total: 1120, method: "online", status: "paid", time: "11:40 AM" },
];

export const demoStaff = [
  { name: "Aarav Sharma", role: "Manager", shift: "9:00 AM – 6:00 PM", status: "On shift" },
  { name: "Rohit Verma", role: "Chef", shift: "10:00 AM – 8:00 PM", status: "On shift" },
  { name: "Neha Singh", role: "Waiter", shift: "12:00 PM – 10:00 PM", status: "On shift" },
  {
    name: "Kunal Mehta",
    role: "Kitchen assistant",
    shift: "10:00 AM – 8:00 PM",
    status: "Off shift",
  },
  { name: "Isha Patel", role: "Cashier", shift: "11:00 AM – 9:00 PM", status: "On shift" },
];

export const demoRequests = [
  { table: 4, type: "water", status: "new", time: "12:44 PM" },
  { table: 11, type: "request_bill", status: "in_progress", time: "12:39 PM" },
  { table: 8, type: "extra_plates", status: "accepted", time: "12:35 PM" },
];

export const demoSales = [
  { day: "Mon", sales: 7200 },
  { day: "Tue", sales: 8400 },
  { day: "Wed", sales: 7900 },
  { day: "Thu", sales: 9600 },
  { day: "Fri", sales: 11200 },
  { day: "Sat", sales: 14800 },
  { day: "Sun", sales: 12480 },
];

export const demoSettings = [
  { label: "Restaurant", value: "Mahaveer Kitchen" },
  { label: "Order confirmation", value: "Manager approval required" },
  { label: "Tax", value: "5%" },
  { label: "Service charge", value: "5%" },
  { label: "Online payments", value: "Enabled in sample settings" },
  { label: "Guest WhatsApp updates", value: "Enabled in sample settings" },
];
