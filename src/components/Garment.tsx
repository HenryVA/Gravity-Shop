import type { Category } from '../types';
import { colorHex } from '../utils/format';

const SHAPES: Record<Category, string> = {
  Polos: 'M32 12 L8 30 L20 44 L32 38 L32 106 L68 106 L68 38 L80 44 L92 30 L68 12 Q50 26 32 12 Z',
  Camisas: 'M32 12 L8 30 L20 44 L32 38 L32 106 L68 106 L68 38 L80 44 L92 30 L68 12 Q50 26 32 12 Z',
  Pantalones: 'M30 10 L70 10 L76 108 L54 108 L50 40 L46 108 L24 108 Z',
  Casacas: 'M32 12 L6 40 L10 88 L24 88 L28 50 L32 52 L32 108 L68 108 L68 52 L72 50 L76 88 L90 88 L94 40 L68 12 Q50 24 32 12 Z',
  Vestidos: 'M38 8 L62 8 L66 36 L84 108 L16 108 L34 36 Z',
};

/** Silueta de prenda usada cuando el producto no tiene fotografía. */
export default function Garment({ category, color }: { category: Category; color: string }) {
  return (
    <svg viewBox="0 0 100 120" role="img" aria-label={category} className="garment">
      <path d={SHAPES[category]} fill={colorHex(color)} stroke="rgba(0,0,0,.3)" strokeWidth="1.5" strokeLinejoin="round" />
      {category === 'Camisas' && <path d="M50 26 V106 M42 14 L50 26 L58 14" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="1.5" />}
      {category === 'Casacas' && <path d="M50 20 V108" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="1.5" />}
      {category === 'Pantalones' && <path d="M50 10 V40" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="1.5" />}
    </svg>
  );
}
