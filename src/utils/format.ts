import type { Product } from '../types';

export const LOW_STOCK = 3;

export const money = (n: number) => `S/ ${n.toFixed(2)}`;
export const dateTime = (t: number) =>
  new Date(t).toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const COLORS: Record<string, string> = {
  negro: '#22262b', blanco: '#f4f4f1', gris: '#9aa0a8', azul: '#2f4bb8', marino: '#1f2d5a', celeste: '#8fb4e3',
  rojo: '#b8322f', vino: '#6d1f35', verde: '#3d7a52', oliva: '#6b6e3a', beige: '#d4c4a5', arena: '#cdb892',
  mostaza: '#d1a22b', rosa: '#e3a1b4', marrón: '#6b4a35', marron: '#6b4a35', café: '#6b4a35',
};
export const colorHex = (name: string) => COLORS[name.trim().toLowerCase()] ?? '#b9bec5';

export const sizesOf = (p: Product) => [...new Set(p.variants.map((v) => v.size))];
export const colorsOf = (p: Product) => [...new Set(p.variants.map((v) => v.color))];
export const totalStock = (p: Product) => p.variants.reduce((s, v) => s + v.stock, 0);
export const variantStock = (p: Product, size: string, color: string) =>
  p.variants.find((v) => v.size === size && v.color === color)?.stock ?? 0;
export const hasLowStock = (p: Product) => p.variants.some((v) => v.stock <= LOW_STOCK);

export const statusClass = (s: string) =>
  'st-' + s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');

export const saleCode = (orderCode: string) => 'VTA-' + orderCode.replace(/^GS-/, '');
