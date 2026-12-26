export type Lang = "en" | "ar";
export type Text = { en: string; ar: string };

export const CATEGORIES = ["tees", "hoodies", "jackets", "bottoms", "accessories"] as const;
export type Category = (typeof CATEGORIES)[number];
export const GENDERS = ["men", "women", "unisex"] as const;
export type Gender = (typeof GENDERS)[number];
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "36", "38", "One size"] as const;

export type Color = { key: string; name: Text; hex: string; images: string[] };
export type Variant = { color: string; size: string; sku: string; stock: number };

export type Product = {
  id: string;
  slug: string;
  name: Text;
  description: Text;
  fit: Text;
  fabric: Text;
  category: Category;
  gender: Gender;
  price: number;
  compareAt: number | null;
  colors: Color[];
  variants: Variant[];
  fresh: boolean;
  active: boolean;
  sold: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
};

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled", "refused"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Where an order may go next. Cancelled and refused orders put their stock back. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "refused"],
  delivered: [],
  cancelled: [],
  refused: [],
};

export type OrderItem = {
  productId: string;
  slug: string;
  name: Text;
  image: string;
  color: string;
  colorName: Text;
  size: string;
  sku: string;
  price: number;
  qty: number;
};

export type Order = {
  id: string;
  number: string;
  token: string;
  lang: Lang;
  customer: { name: string; phone: string; altPhone: string; governorate: string; city: string; address: string; notes: string };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode: string;
  shipping: number;
  total: number;
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
  adminNote: string;
  createdAt: string;
};

export type Zone = "cairo" | "delta" | "canal" | "upper" | "frontier";
export type ZoneRate = { fee: number; minDays: number; maxDays: number };
export type Settings = {
  announcements: Text[];
  freeShippingOver: number;
  whatsapp: string;
  zones: Record<Zone, ZoneRate>;
};

export type Review = {
  id: string;
  productId: string;
  productName: Text;
  name: string;
  rating: number;
  body: string;
  fit: "small" | "true" | "large";
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

export type Promo = {
  id: string;
  code: string;
  type: "percent" | "fixed" | "shipping";
  value: number;
  minSubtotal: number;
  maxUses: number | null;
  used: number;
  expiresAt: string | null;
  active: boolean;
};

export type CartLine = { productId: string; color: string; size: string; qty: number };
export type QuoteLine = OrderItem & { stock: number };
export type Quote = {
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  promoCode: string;
  promoError: "invalid" | "minimum" | null;
  promoMinimum: number;
  shipping: number | null;
  freeShippingOver: number;
  total: number;
};
