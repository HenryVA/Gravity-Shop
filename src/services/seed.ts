import type { Category, Order, OrderItem, Product } from '../types';

const DAY = 86_400_000;
const now = Date.now();

function mk(
  id: string, name: string, category: Category, price: number, description: string,
  sizes: string[], colors: string[], stocks: number[], featured: boolean, daysAgo: number,
): Product {
  let k = 0;
  const photos: Record<string, string> = {
    p_polo_basico: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
    p_polo_oversize: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85',
    p_camisa_lino: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85',
    p_camisa_oxford: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85',
    p_jean_recto: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=85',
    p_jogger: 'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=900&q=85',
    p_casaca_bomber: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85',
    p_casaca_denim: 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=900&q=85',
    p_vestido_midi: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85',
    p_vestido_camisero: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=85',
  };
  return {
    id, name, description, category, price, images: [photos[id]].filter(Boolean), published: true, featured,
    createdAt: now - daysAgo * DAY,
    variants: sizes.flatMap((size) => colors.map((color) => ({ size, color, stock: stocks[k++ % stocks.length] + 4 }))),
  };
}

export function seedProducts(): Product[] {
  const list = [
    mk('p_polo_basico', 'Polo Básico Pima', 'Polos', 39.9, 'Polo de algodón pima, corte recto y cuello reforzado. Se siente liviano y mantiene la forma después de lavarlo.', ['S', 'M', 'L', 'XL'], ['Negro', 'Blanco', 'Marino'], [12, 8, 5, 3, 10, 6], true, 2),
    mk('p_polo_oversize', 'Polo Oversize Gravity', 'Polos', 54.9, 'Polo de caída amplia con hombro bajo. Algodón grueso de 220 g.', ['S', 'M', 'L'], ['Arena', 'Negro'], [7, 6, 4, 2, 9, 5], false, 5),
    mk('p_camisa_lino', 'Camisa de Lino', 'Camisas', 89.9, 'Camisa de lino lavado, manga larga, cuello clásico. Ideal para clima cálido.', ['S', 'M', 'L', 'XL'], ['Celeste', 'Beige'], [6, 4, 8, 2], true, 9),
    mk('p_camisa_oxford', 'Camisa Oxford', 'Camisas', 99.9, 'Oxford de algodón con botones en el cuello y bolsillo al pecho.', ['M', 'L', 'XL'], ['Blanco', 'Azul'], [5, 7, 3, 6, 4, 1], false, 20),
    mk('p_jean_recto', 'Jean Recto', 'Pantalones', 129.9, 'Jean de corte recto, tiro medio y denim con 2 % de elastano.', ['28', '30', '32', '34'], ['Azul', 'Negro'], [4, 6, 8, 5, 3, 7, 2, 6], true, 12),
    mk('p_jogger', 'Jogger Técnico', 'Pantalones', 109.9, 'Jogger con cintura elástica, bolsillos con cierre y tobillo ajustable.', ['S', 'M', 'L'], ['Gris', 'Negro', 'Oliva'], [8, 5, 6, 0, 9, 4, 7, 3, 5], false, 15),
    mk('p_casaca_bomber', 'Casaca Bomber', 'Casacas', 189.9, 'Bomber ligera con cierre metálico y puños elásticos. Forro interior suave.', ['M', 'L', 'XL'], ['Negro', 'Oliva'], [3, 4, 2, 5, 1, 3], true, 4),
    mk('p_casaca_denim', 'Casaca Denim', 'Casacas', 169.9, 'Casaca de denim con botones metálicos y dos bolsillos frontales.', ['S', 'M', 'L'], ['Azul'], [6, 3, 4], false, 30),
    mk('p_vestido_midi', 'Vestido Midi Satín', 'Vestidos', 149.9, 'Vestido midi de satín con caída fluida, escote en V y espalda cubierta.', ['S', 'M', 'L'], ['Vino', 'Negro'], [4, 5, 3, 6, 2, 4], true, 7),
    mk('p_vestido_camisero', 'Vestido Camisero', 'Vestidos', 119.9, 'Vestido tipo camisa con cinturón, manga corta y botones hasta el dobladillo.', ['S', 'M', 'L'], ['Rosa', 'Verde'], [5, 3, 4, 2, 6, 3], false, 40),
  ];
  // Pocas variantes con stock bajo o agotado, para mostrar los indicadores del panel.
  const setStock = (id: string, size: string, color: string, n: number) => {
    const v = list.find((p) => p.id === id)!.variants.find((x) => x.size === size && x.color === color)!;
    v.stock = n;
  };
  setStock('p_casaca_bomber', 'M', 'Negro', 2);
  setStock('p_jogger', 'M', 'Oliva', 0);
  setStock('p_camisa_lino', 'M', 'Beige', 3);
  setStock('p_polo_oversize', 'L', 'Negro', 1);
  return list;
}

function line(products: Product[], id: string, size: string, color: string, qty: number): OrderItem {
  const p = products.find((x) => x.id === id)!;
  return { productId: id, name: p.name, price: p.price, size, color, qty };
}

/** Pedidos de ejemplo. Los no cancelados ya tienen el stock descontado en los datos semilla. */
export function seedOrders(ps: Product[] = seedProducts()): Order[] {
  const mkOrder = (
    code: string, customerName: string, phone: string, address: string, notes: string,
    items: OrderItem[], status: Order['status'], hoursAgo: number,
  ): Order => ({
    code, customerName, phone, address, notes, items, status,
    total: items.reduce((s, i) => s + i.price * i.qty, 0),
    createdAt: now - hoursAgo * 3_600_000,
    stockDeducted: status !== 'Cancelado',
  });
  return [
    mkOrder('GS-DEMO01', 'María Torres', '987654321', 'Jr. Dos de Mayo 245, Huánuco', 'Entregar por la tarde', [line(ps, 'p_polo_basico', 'M', 'Negro', 2), line(ps, 'p_jean_recto', '30', 'Azul', 1)], 'Pendiente', 3),
    mkOrder('GS-DEMO02', 'Luis Alvarado', '956123478', 'Av. Universitaria 1020, Huánuco', '', [line(ps, 'p_casaca_bomber', 'L', 'Negro', 1)], 'Confirmado', 20),
    mkOrder('GS-DEMO03', 'Camila Rojas', '944555666', 'Recojo en tienda', 'Paso el sábado', [line(ps, 'p_vestido_midi', 'S', 'Vino', 1)], 'En preparación', 30),
    mkOrder('GS-DEMO04', 'Diego Paredes', '933222111', 'Psje. Los Pinos 12, Amarilis', '', [line(ps, 'p_camisa_lino', 'M', 'Celeste', 1), line(ps, 'p_polo_oversize', 'M', 'Arena', 1)], 'Entregado', 96),
    mkOrder('GS-DEMO05', 'Rosa Medina', '922111000', 'Jr. Huallayco 330, Huánuco', 'Cambio de opinión', [line(ps, 'p_jogger', 'M', 'Gris', 2)], 'Cancelado', 120),
  ];
}
