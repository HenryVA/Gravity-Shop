import { useState } from 'react';
import type { Product } from '../types';
import Garment from './Garment';

export default function ProductImage({ product, src, color }: { product: Product; src?: string; color?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const url = src ?? product.images[0];
  return (
    <div className="pimg">
      {url && failed !== url ? (
        <img src={url} alt={product.name} loading="lazy" onError={() => setFailed(url)} />
      ) : (
        <Garment category={product.category} color={color ?? product.variants[0]?.color ?? 'Gris'} />
      )}
    </div>
  );
}
