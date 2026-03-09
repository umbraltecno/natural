export interface Product {
  id: number;
  code: string;
  name: string;
  price: number;
  cost: number;
  unit_type: 'unit' | 'weight';
  stock: number;
  min_stock: number;
  category_id?: number;
  supplier_id?: number;
}

export interface Batch {
  id: number;
  product_id: number;
  product_name?: string;
  batch_number: string;
  expiry_date: string;
  quantity: number;
}

export interface Customer {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  points: number;
}

export interface SaleItem {
  product_id: number;
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface Sale {
  id?: number;
  customer_id?: number;
  total: number;
  items: SaleItem[];
  date?: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact?: string;
  email?: string;
}
