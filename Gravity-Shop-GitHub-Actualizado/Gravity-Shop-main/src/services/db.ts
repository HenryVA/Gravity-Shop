import type { CartItem, Customer, Order, OrderItem, OrderStatus, Product, Variant } from '../types';
import { seedOrders, seedProducts } from './seed';
import { isSupabaseConfigured } from '../lib/supabase';
import { deleteRemoteProduct, updateRemotePublished, updateRemoteStock, upsertRemoteProduct } from './productsRemote';
import { createRemoteOrder, updateRemoteOrderStatus } from './ordersRemote';

export const KEYS = {
  products: 'gs_products',
  orders: 'gs_orders',
  cart: 'gs_cart',
  admin: 'gs_admin',
  seeded: 'gs_seed_v2',
} as const;

export const EMPTY: never[] = [];

export const ADMIN_USER = 'admin@gravity.shop';
export const ADMIN_PASS = 'gravity123';

type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/* ---------- Acceso base a LocalStorage ---------- */
function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event('gs-change'));
}

function deductOrderStock(products: Product[], orders: Order[]): Product[] {
  const deductions = new Map<string, number>();
  for (const order of orders) {
    if (!order.stockDeducted || order.status === 'Cancelado') continue;
    for (const item of order.items) {
      const key = `${item.productId}|${item.size}|${item.color}`;
      deductions.set(key, (deductions.get(key) ?? 0) + item.qty);
    }
  }
  return products.map((product) => ({
    ...product,
    variants: product.variants.map((variant) => {
      const key = `${product.id}|${variant.size}|${variant.color}`;
      const deduction = deductions.get(key) ?? 0;
      return deduction ? { ...variant, stock: Math.max(0, variant.stock - deduction) } : variant;
    }),
  }));
}

export function seedIfNeeded() {
  if (localStorage.getItem(KEYS.seeded)) return;

  // Migración segura de la primera semilla: corrige el inventario demo sin
  // reemplazar productos ni pedidos que el usuario ya haya modificado.
  if (localStorage.getItem('gs_seed_v1') === '1') {
    const existingProducts = read<Product[]>(KEYS.products, []);
    const existingOrders = read<Order[]>(KEYS.orders, []);
    const demoOrders = existingOrders.filter((order) => order.code.startsWith('GS-DEMO'));
    if (existingProducts.length && demoOrders.length) {
      localStorage.setItem(KEYS.products, JSON.stringify(deductOrderStock(existingProducts, demoOrders)));
      window.dispatchEvent(new Event('gs-change'));
    }
    localStorage.setItem(KEYS.seeded, '1');
    return;
  }

  const products = seedProducts();
  const orders = seedOrders(products);
  const productsWithReservedStock = deductOrderStock(products, orders);
  localStorage.setItem(KEYS.products, JSON.stringify(productsWithReservedStock));
  localStorage.setItem(KEYS.orders, JSON.stringify(orders));
  localStorage.setItem(KEYS.seeded, '1');
}

const uid = () => 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- Productos e inventario ---------- */
export const getProducts = () => read<Product[]>(KEYS.products, []);

export async function saveProduct(p: Product) {
  if (isSupabaseConfigured) { await upsertRemoteProduct(p); window.dispatchEvent(new Event('gs-change')); return; }
  const list = getProducts();
  const i = list.findIndex((x) => x.id === p.id);
  if (i >= 0) list[i] = p; else list.unshift(p);
  write(KEYS.products, list);
}
export const newProductId = () => (isSupabaseConfigured && typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : uid());

export async function deleteProduct(id: string) {
  if (isSupabaseConfigured) { await deleteRemoteProduct(id); window.dispatchEvent(new Event('gs-change')); return; }
  write(KEYS.products, getProducts().filter((p) => p.id !== id));
  // el carrito no debe conservar prendas eliminadas
  write(KEYS.cart, getCart().filter((c) => c.productId !== id));
}

export async function setPublished(id: string, published: boolean) {
  if (isSupabaseConfigured) { await updateRemotePublished(id, published); window.dispatchEvent(new Event('gs-change')); return; }
  write(KEYS.products, getProducts().map((p) => (p.id === id ? { ...p, published } : p)));
}

export async function setVariantStock(id: string, size: string, color: string, stock: number) {
  if (isSupabaseConfigured) { await updateRemoteStock(id, size, color, stock); window.dispatchEvent(new Event('gs-change')); return; }
  const value = Math.max(0, Math.floor(Number.isFinite(stock) ? stock : 0));
  write(
    KEYS.products,
    getProducts().map((p) =>
      p.id === id
        ? { ...p, variants: p.variants.map((v) => (v.size === size && v.color === color ? { ...v, stock: value } : v)) }
        : p,
    ),
  );
}

/* ---------- Carrito ---------- */
export const getCart = () => read<CartItem[]>(KEYS.cart, []);
const same = (a: CartItem, b: Pick<CartItem, 'productId' | 'size' | 'color'>) =>
  a.productId === b.productId && a.size === b.size && a.color === b.color;

export function addToCart(item: CartItem): Result {
  const p = getProducts().find((x) => x.id === item.productId);
  if (!p || !p.published) return fail('Esta prenda ya no está disponible.');
  const available = p.variants.find((v) => v.size === item.size && v.color === item.color)?.stock ?? 0;
  const cart = getCart();
  const line = cart.find((c) => same(c, item));
  const wanted = (line?.qty ?? 0) + item.qty;
  if (wanted > available) {
    return fail(available === 0 ? 'Esta talla y color está agotada.' : `Solo quedan ${available} unidades de esta talla y color.`);
  }
  if (line) line.qty = wanted; else cart.push({ ...item });
  write(KEYS.cart, cart);
  return { ok: true, data: undefined };
}

export function setCartQty(key: Pick<CartItem, 'productId' | 'size' | 'color'>, qty: number) {
  const p = getProducts().find((x) => x.id === key.productId);
  const available = p?.variants.find((v) => v.size === key.size && v.color === key.color)?.stock ?? 0;
  const q = Math.min(Math.max(1, qty), Math.max(1, available));
  write(KEYS.cart, getCart().map((c) => (same(c, key) ? { ...c, qty: q } : c)));
}
export function removeFromCart(key: Pick<CartItem, 'productId' | 'size' | 'color'>) {
  write(KEYS.cart, getCart().filter((c) => !same(c, key)));
}
export const clearCart = () => write(KEYS.cart, []);

/* ---------- Pedidos ---------- */
export const getOrders = () => read<Order[]>(KEYS.orders, []);

function newOrderCode(existing: Order[]) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = 'GS-';
    for (let i = 0; i < 6; i++) c += alphabet[Math.floor(Math.random() * alphabet.length)];
    if (!existing.some((o) => o.code === c)) return c;
  }
}

export const normalizePhone = (s: string) => s.replace(/\D/g, '');

/** Registra el pedido y descuenta el stock una sola vez. */
export async function createOrder(customer: Customer, cart: CartItem[]): Promise<Result<Order>> {
  const name = customer.customerName.trim();
  const phone = normalizePhone(customer.phone);
  const address = customer.address.trim();
  if (name.length < 3) return fail('Escribe tu nombre completo.');
  if (phone.length !== 9) return fail('El celular debe tener 9 dígitos.');
  if (address.length < 5) return fail('Indica una dirección o lugar de entrega.');
  if (cart.length === 0) return fail('Tu carrito está vacío.');
  if (cart.some((line) => !Number.isInteger(line.qty) || line.qty < 1)) return fail('Una cantidad del carrito no es válida.');
  if (isSupabaseConfigured) {
    try { const order = await createRemoteOrder({ ...customer, customerName:name, phone, address }, cart); clearCart(); window.dispatchEvent(new Event('gs-change')); return { ok:true, data:order }; }
    catch (error) { return fail(error instanceof Error ? error.message : 'No se pudo registrar el pedido.'); }
  }

  const products = getProducts();
  const items: OrderItem[] = [];
  for (const line of cart) {
    const p = products.find((x) => x.id === line.productId);
    const v = p?.variants.find((x) => x.size === line.size && x.color === line.color);
    if (!p || !p.published || !v) return fail('Una prenda de tu carrito ya no está disponible. Revisa tu carrito.');
    if (v.stock < line.qty) return fail(`No hay stock suficiente de ${p.name} (${line.size}, ${line.color}). Quedan ${v.stock}.`);
    items.push({ ...line, name: p.name, price: p.price });
  }
  const updated = products.map((p) => ({
    ...p,
    variants: p.variants.map((v): Variant => {
      const taken = items.filter((i) => i.productId === p.id && i.size === v.size && i.color === v.color).reduce((s, i) => s + i.qty, 0);
      return taken ? { ...v, stock: v.stock - taken } : v;
    }),
  }));
  const orders = getOrders();
  const order: Order = {
    code: newOrderCode(orders),
    customerName: name,
    phone,
    address,
    notes: customer.notes.trim(),
    items,
    total: items.reduce((s, i) => s + i.price * i.qty, 0),
    status: 'Pendiente',
    createdAt: Date.now(),
    stockDeducted: true,
  };
  write(KEYS.products, updated);
  write(KEYS.orders, [order, ...orders]);
  clearCart();
  return { ok: true, data: order };
}

/** Cambia el estado. Entregado y Cancelado son finales. Al cancelar se restituye el stock una sola vez. */
export async function updateOrderStatus(code: string, next: OrderStatus): Promise<Result> {
  if (isSupabaseConfigured) {
    try { await updateRemoteOrderStatus(code,next); window.dispatchEvent(new Event('gs-change')); return {ok:true,data:undefined}; }
    catch(error) { return fail(error instanceof Error ? error.message : 'No se pudo actualizar el pedido.'); }
  }
  const orders = getOrders();
  const order = orders.find((o) => o.code === code);
  if (!order) return fail('Pedido no encontrado.');
  if (order.status === 'Entregado' || order.status === 'Cancelado') return fail('Este pedido ya está cerrado y no admite cambios.');
  if (order.status === next) return { ok: true, data: undefined };

  if (next === 'Cancelado' && order.stockDeducted) {
    write(
      KEYS.products,
      getProducts().map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          const back = order.items.filter((i) => i.productId === p.id && i.size === v.size && i.color === v.color).reduce((s, i) => s + i.qty, 0);
          return back ? { ...v, stock: v.stock + back } : v;
        }),
      })),
    );
    order.stockDeducted = false;
  }
  order.status = next;
  write(KEYS.orders, orders);
  return { ok: true, data: undefined };
}

export const findOrder = (orders: Order[], code: string, phone: string) =>
  orders.find((o) => o.code === code.trim().toUpperCase() && o.phone === normalizePhone(phone));

/* ---------- Sesión administrativa simulada ---------- */
export function adminLogin(user: string, pass: string) {
  if (user.trim().toLowerCase() === ADMIN_USER && pass === ADMIN_PASS) {
    write(KEYS.admin, true);
    return true;
  }
  return false;
}
export const adminLogout = () => write(KEYS.admin, false);
