import { useEffect, useState } from 'react';
import { useCart, useCatalog } from './useStore';
import { removeFromCart } from '../services/db';

/** Quita del carrito las prendas que ya no existen u ocultas, solo con el catálogo bien cargado. */
export function usePrunedCatalog() {
  const catalog = useCatalog();
  const cart = useCart();
  const [removed, setRemoved] = useState(false);
  useEffect(() => {
    if (catalog.loading || catalog.error) return;
    const gone = cart.filter((c) => !catalog.products.some((p) => p.id === c.productId && p.published));
    if (gone.length) { gone.forEach(removeFromCart); setRemoved(true); }
  }, [catalog.loading, catalog.error, catalog.products, cart]);
  return { ...catalog, removed };
}
