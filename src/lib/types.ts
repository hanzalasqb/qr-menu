export type OrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";
export type Role = "owner" | "kitchen";

export type Hotel = {
  id: number;
  name: string;
  tagline: string;
  logo: string | null;
  theme_color: string;
  currency: string;
  accepting: number;
  public_url: string | null;
};
export type Category = { id: number; name: string; position: number };
export type MenuItem = {
  id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  image: string | null;
  available: number;
};
export type Table = { id: number; label: string; token: string };
export type OrderLine = { name: string; price: number; quantity: number };
export type Order = {
  id: number;
  order_no: number;
  table_id: number | null;
  table_label: string;
  status: OrderStatus;
  total: number;
  note: string;
  created_at: number;
  updated_at: number;
  items: OrderLine[];
};
export type User = { id: number; hotel_id: number; name: string; email: string; role: Role };