import { useEffect, useState } from 'react';
import { useLocal } from './useLocal';
import { KEYS, EMPTY } from '../services/db';
import type { CartItem, Order, Product } from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fetchRemoteProducts } from '../services/productsRemote';
import { fetchRemoteOrders } from '../services/ordersRemote';

export function useCatalog() {
  const [loading,setLoading] = useState(isSupabaseConfigured);
  const [error,setError] = useState(false);
  const localProducts = useLocal<Product[]>(KEYS.products, EMPTY as Product[]);
  const [remoteProducts,setRemoteProducts] = useState<Product[]>([]);
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    const load = () => fetchRemoteProducts().then(rows=>{
      if (!active) return;
      // El carrito conserva su estado local y consulta getProducts() para validar
      // talla/color/stock. Sin esta caché, los productos remotos se muestran pero
      // no se pueden añadir al carrito cuando Supabase está activo.
      try { localStorage.setItem(KEYS.products, JSON.stringify(rows)); } catch (err) {
        console.error('No se pudo actualizar la caché local del catálogo:', err);
      }
      setRemoteProducts(rows); setLoading(false); setError(false);
    }).catch(err=>{console.error(err); if(active){setLoading(false);setError(true);}});
    void load();
    const refresh = () => void load();
    window.addEventListener('gs-change', refresh);
    const channel = supabase.channel('gravity-products-live').on('postgres_changes',{event:'*',schema:'public',table:'products'},refresh).on('postgres_changes',{event:'*',schema:'public',table:'product_variants'},refresh).subscribe();
    return ()=>{active=false;window.removeEventListener('gs-change',refresh);void supabase?.removeChannel(channel)};
  },[]);
  return { products: isSupabaseConfigured ? remoteProducts : localProducts, loading, error };
}
export const useProducts = () => useCatalog().products;
export function useOrders() {
  const localOrders = useLocal<Order[]>(KEYS.orders, EMPTY as Order[]);
  const [remoteOrders,setRemoteOrders] = useState<Order[]>([]);
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;
    const load = () => fetchRemoteOrders().then(rows=>{if(active)setRemoteOrders(rows)}).catch(err=>console.error('No se pudieron cargar pedidos:',err));
    void load();
    const channel = supabase.channel('gravity-orders-live').on('postgres_changes',{event:'*',schema:'public',table:'orders'},()=>void load()).on('postgres_changes',{event:'*',schema:'public',table:'order_items'},()=>void load()).subscribe();
    const refresh = () => void load();
    window.addEventListener('gs-change',refresh);
    return ()=>{active=false;window.removeEventListener('gs-change',refresh);void supabase?.removeChannel(channel)};
  },[]);
  return isSupabaseConfigured ? remoteOrders : localOrders;
}
export const useCart = () => useLocal<CartItem[]>(KEYS.cart, EMPTY as CartItem[]);
export const useIsAdmin = () => useLocal<boolean>(KEYS.admin, false);
