export type UserRole = "admin" | "kasir" | "gudang";
export type PaymentMethod = "cash" | "transfer" | "qris";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  phone: string;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  sku: string;
  name: string;
  brand: string;
  specifications: string | null;
  purchase_price: number;
  selling_price: number;
  stock: number;
  warranty_months: number;
  image: string | null;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, "id" | "name" | "slug"> | null;
}

export interface Purchase {
  id: number;
  invoice_number: string;
  supplier_id: number;
  user_id: string;
  purchase_date: string;
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  supplier?: Pick<Supplier, "id" | "name" | "phone" | "address"> | null;
  user?: Pick<UserProfile, "id" | "name"> | null;
  purchase_details?: PurchaseDetail[];
}

export interface PurchaseDetail {
  id: number;
  purchase_id: number;
  product_id: number;
  quantity: number;
  unit_cost: number;
  subtotal: number;
  product?: (Pick<Product, "id" | "sku" | "name" | "brand"> & { category?: { name: string } | null }) | null;
}

export interface Sale {
  id: number;
  invoice_code: string;
  user_id: string;
  customer_name: string;
  total_price: number;
  paid_amount: number;
  change_amount: number;
  payment_method: PaymentMethod;
  created_at: string;
  updated_at: string;
  user?: Pick<UserProfile, "id" | "name"> | null;
  sale_details?: SaleDetail[];
}

export interface SaleDetail {
  id: number;
  sale_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  unit_cost: number | null;
  subtotal: number;
  serial_number: string | null;
  product?: (Pick<Product, "id" | "sku" | "name" | "brand" | "warranty_months" | "purchase_price"> & {
    category?: { name: string } | null;
  }) | null;
}
