-- GRAVITY SHOP | Esquema inicial para Supabase (PostgreSQL)
-- Ejecutar en Supabase > SQL Editor, sobre un proyecto nuevo.
-- Este esquema está preparado para el siguiente paso de integración del frontend.

create extension if not exists pgcrypto;

-- Roles administrativos asociados a usuarios creados en Supabase Auth.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'customer' check (role in ('admin', 'customer')),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  description text not null default '',
  category text not null check (category in ('Polos', 'Camisas', 'Pantalones', 'Casacas', 'Vestidos')),
  price numeric(10,2) not null check (price > 0),
  images text[] not null default '{}',
  is_published boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (product_id, size, color)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_name text not null,
  phone text not null,
  address text not null,
  notes text not null default '',
  status text not null default 'Pendiente'
    check (status in ('Pendiente', 'Confirmado', 'En preparación', 'Listo para entrega', 'Entregado', 'Cancelado')),
  total numeric(12,2) not null default 0 check (total >= 0),
  stock_deducted boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price > 0),
  line_total numeric(12,2) generated always as (quantity * unit_price) stored
);

create index if not exists idx_products_published on public.products(is_published);
create index if not exists idx_products_category on public.products(category);
create index if not exists idx_variants_product on public.product_variants(product_id);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_code_phone on public.orders(code, phone);
create index if not exists idx_order_items_order on public.order_items(order_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders
for each row execute function public.set_updated_at();

-- Función auxiliar para comprobar el rol sin exponer perfiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Perfiles: cada usuario solo puede leer su propio perfil; administración protegida.
drop policy if exists "profile read own or admin" on public.profiles;
create policy "profile read own or admin" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_admin());

drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Catálogo público: solo productos publicados y sus variantes.
drop policy if exists "public read published products" on public.products;
create policy "public read published products" on public.products
for select to anon, authenticated using (is_published or public.is_admin());

drop policy if exists "admin manage products" on public.products;
create policy "admin manage products" on public.products
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read variants of published products" on public.product_variants;
create policy "public read variants of published products" on public.product_variants
for select to anon, authenticated using (
  exists (select 1 from public.products p where p.id = product_id and (p.is_published or public.is_admin()))
);

drop policy if exists "admin manage variants" on public.product_variants;
create policy "admin manage variants" on public.product_variants
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Los pedidos no se consultan directamente de forma pública. Se usan RPCs que validan
-- código + celular. El administrador sí puede consultarlos y gestionarlos.
drop policy if exists "admin read orders" on public.orders;
create policy "admin read orders" on public.orders
for select to authenticated using (public.is_admin());

drop policy if exists "admin update orders" on public.orders;
create policy "admin update orders" on public.orders
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read order items" on public.order_items;
create policy "admin read order items" on public.order_items
for select to authenticated using (public.is_admin());

-- RPC transaccional: valida stock, descuenta variantes y crea el pedido de forma atómica.
create or replace function public.create_public_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_notes text default '',
  p_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_order_id uuid;
  v_item jsonb;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_quantity integer;
  v_total numeric(12,2) := 0;
  v_items jsonb := '[]'::jsonb;
begin
  if char_length(trim(coalesce(p_customer_name, ''))) < 3 then
    raise exception 'Escribe tu nombre completo.';
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) <> 9 then
    raise exception 'El celular debe tener 9 dígitos.';
  end if;
  if char_length(trim(coalesce(p_address, ''))) < 5 then
    raise exception 'Indica una dirección o lugar de entrega.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El carrito está vacío.';
  end if;

  loop
    v_code := 'GS-' || upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 6));
    exit when not exists (select 1 from public.orders where code = v_code);
  end loop;

  insert into public.orders(code, customer_name, phone, address, notes, status, total, stock_deducted)
  values (v_code, trim(p_customer_name), regexp_replace(p_phone, '\D', '', 'g'), trim(p_address), coalesce(trim(p_notes), ''), 'Pendiente', 0, true)
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 then raise exception 'La cantidad del producto no es válida.'; end if;

    select pv.* into v_variant
    from public.product_variants pv
    where pv.id = (v_item->>'variant_id')::uuid
    for update;
    if not found then raise exception 'Una variante del carrito ya no está disponible.'; end if;

    select p.* into v_product
    from public.products p
    where p.id = v_variant.product_id and p.is_published = true;
    if not found then raise exception 'Una prenda ya no está disponible.'; end if;

    if v_variant.stock < v_quantity then
      raise exception 'Stock insuficiente para % (talla %, color %). Disponible: %', v_product.name, v_variant.size, v_variant.color, v_variant.stock;
    end if;

    update public.product_variants set stock = stock - v_quantity where id = v_variant.id;
    insert into public.order_items(order_id, product_id, product_variant_id, product_name, size, color, quantity, unit_price)
    values (v_order_id, v_product.id, v_variant.id, v_product.name, v_variant.size, v_variant.color, v_quantity, v_product.price);

    v_total := v_total + (v_product.price * v_quantity);
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name,
      'variant_id', v_variant.id,
      'size', v_variant.size,
      'color', v_variant.color,
      'quantity', v_quantity,
      'unit_price', v_product.price
    ));
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return jsonb_build_object(
    'id', v_order_id,
    'code', v_code,
    'customer_name', trim(p_customer_name),
    'phone', regexp_replace(p_phone, '\D', '', 'g'),
    'address', trim(p_address),
    'notes', coalesce(trim(p_notes), ''),
    'status', 'Pendiente',
    'total', v_total,
    'created_at', now(),
    'items', v_items
  );
end;
$$;

-- RPC pública restringida: solo devuelve un pedido cuando coinciden código y celular.
create or replace function public.track_public_order(p_code text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  select * into v_order
  from public.orders
  where code = upper(trim(p_code))
    and phone = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  if not found then return null; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'product_id', product_id,
    'name', product_name,
    'size', size,
    'color', color,
    'qty', quantity,
    'price', unit_price
  )), '[]'::jsonb) into v_items
  from public.order_items where order_id = v_order.id;

  return jsonb_build_object(
    'code', v_order.code,
    'customer_name', v_order.customer_name,
    'phone', v_order.phone,
    'address', v_order.address,
    'notes', v_order.notes,
    'status', v_order.status,
    'total', v_order.total,
    'created_at', v_order.created_at,
    'items', v_items
  );
end;
$$;

-- Solo un administrador autenticado puede cambiar estados. Cancelar repone el stock una vez.
create or replace function public.admin_update_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'No autorizado.'; end if;
  if p_status not in ('Pendiente', 'Confirmado', 'En preparación', 'Listo para entrega', 'Entregado', 'Cancelado') then
    raise exception 'Estado de pedido no válido.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pedido no encontrado.'; end if;
  if v_order.status in ('Entregado', 'Cancelado') then raise exception 'Este pedido ya está cerrado.'; end if;

  if p_status = 'Cancelado' and v_order.stock_deducted then
    update public.product_variants pv
    set stock = pv.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = v_order.id and oi.product_variant_id = pv.id;
    update public.orders set stock_deducted = false where id = v_order.id;
  end if;

  update public.orders set status = p_status where id = v_order.id;
end;
$$;

revoke all on function public.create_public_order(text, text, text, text, jsonb) from public;
grant execute on function public.create_public_order(text, text, text, text, jsonb) to anon, authenticated;
revoke all on function public.track_public_order(text, text) from public;
grant execute on function public.track_public_order(text, text) to anon, authenticated;
revoke all on function public.admin_update_order_status(uuid, text) from public;
grant execute on function public.admin_update_order_status(uuid, text) to authenticated;

-- Vista de ventas: las ventas son los pedidos entregados; no se duplican en otra tabla.
create or replace view public.sales with (security_invoker = true) as
select id, code, customer_name, created_at, total, status
from public.orders
where status = 'Entregado';

comment on schema public is 'Gravity Shop - esquema inicial de comercio electrónico';
