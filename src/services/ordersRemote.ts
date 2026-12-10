import { supabase } from '../lib/supabase';
import type { Customer, Order, OrderItem, OrderStatus } from '../types';

const statuses: OrderStatus[] = ['Pendiente','Confirmado','En preparación','Listo para entrega','Entregado','Cancelado'];
const fromDb = (row: any): Order => ({
  code: row.code, customerName: row.customer_name, phone: row.phone, address: row.address, notes: row.notes ?? '',
  total: Number(row.total), status: row.status, createdAt: new Date(row.created_at).getTime(), stockDeducted: Boolean(row.stock_deducted), deliveredAt: row.delivered_at ? new Date(row.delivered_at).getTime() : undefined,
  items: (row.order_items ?? []).map((i: any): OrderItem => ({ productId: i.product_id ?? '', size: i.size, color: i.color, qty: i.quantity, name: i.product_name, price: Number(i.unit_price) }))
});

export async function createRemoteOrder(customer: Customer, cart: {productId:string; size:string; color:string; qty:number}[]): Promise<Order> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: products, error: productsError } = await supabase.from('products').select('id,product_variants(id,size,color)').in('id', [...new Set(cart.map(x=>x.productId))]);
  if (productsError) throw productsError;
  const variants = new Map<string,string>();
  for (const p of products ?? []) for (const v of (p as any).product_variants ?? []) variants.set(`${p.id}|${v.size}|${v.color}`, v.id);
  const items = cart.map(line => {
    const variant_id = variants.get(`${line.productId}|${line.size}|${line.color}`);
    if (!variant_id) throw new Error(`La variante ${line.size} / ${line.color} ya no está disponible. Actualiza el carrito.`);
    return { variant_id, quantity: line.qty };
  });
  const { data, error } = await supabase.rpc('create_public_order', {
    p_customer_name: customer.customerName, p_phone: customer.phone, p_address: customer.address,
    p_notes: customer.notes ?? '', p_items: items
  });
  if (error) throw new Error(error.message);
  const r = data as any;
  return { code:r.code, customerName:r.customer_name, phone:r.phone, address:r.address, notes:r.notes ?? '', total:Number(r.total), status:r.status, createdAt:new Date(r.created_at).getTime(), stockDeducted:true,
    items:(r.items ?? []).map((i:any)=>({productId:i.product_id ?? '',size:i.size,color:i.color,qty:i.quantity,name:i.product_name,price:Number(i.unit_price)})) };
}

export async function fetchRemoteOrders(): Promise<Order[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('orders').select('*,order_items(product_id,product_variant_id,product_name,size,color,quantity,unit_price)').order('created_at',{ascending:false});
  if (error) throw error;
  return (data ?? []).map(fromDb);
}

export async function updateRemoteOrderStatus(code:string, status:OrderStatus):Promise<void> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  if (!statuses.includes(status)) throw new Error('Estado de pedido no válido.');
  const { data: order, error: lookupError } = await supabase.from('orders').select('id').eq('code',code).single();
  if (lookupError) throw new Error(lookupError.message);
  const { error } = await supabase.rpc('admin_update_order_status',{p_order_id:order.id,p_status:status});
  if (error) throw new Error(error.message);
}

export async function trackRemoteOrder(code:string, phone:string):Promise<Order|null> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.rpc('track_public_order',{p_code:code.trim().toUpperCase(),p_phone:phone.replace(/\D/g,'')});
  if (error) throw new Error(error.message);
  if (!data) return null;
  const r=data as any;
  return {code:r.code,customerName:r.customer_name,phone:r.phone,address:r.address,notes:r.notes??'',total:Number(r.total),status:r.status,createdAt:new Date(r.created_at).getTime(),stockDeducted:r.status!=='Cancelado',items:(r.items??[]).map((i:any)=>({productId:i.product_id??'',name:i.name,size:i.size,color:i.color,qty:i.qty,price:Number(i.price)}))};
}
