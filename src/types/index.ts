export const CATEGORIES = ['Polos', 'Camisas', 'Pantalones', 'Casacas', 'Vestidos'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Variant { id?: string; size: string; color: string; stock: number }

export interface Product {
  id: string;
  name: string;
  description: string;
  category: Category;
  price: number;
  images: string[];
  published: boolean;
  featured: boolean;
  createdAt: number;
  variants: Variant[];
}

export const ORDER_FLOW = ['Pendiente', 'Confirmado', 'En preparación', 'Listo para entrega', 'Entregado'] as const;
export type OrderStatus = (typeof ORDER_FLOW)[number] | 'Cancelado';
export const ALL_STATUSES: OrderStatus[] = [...ORDER_FLOW, 'Cancelado'];

export interface CartItem { productId: string; size: string; color: string; qty: number }
export interface OrderItem extends CartItem { name: string; price: number }

export interface Customer { customerName: string; phone: string; address: string; notes: string }

export interface Order extends Customer {
  code: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: number;
  deliveredAt?: number;
  /** true mientras el pedido tiene stock descontado; evita descuentos y restituciones dobles */
  stockDeducted: boolean;
}
