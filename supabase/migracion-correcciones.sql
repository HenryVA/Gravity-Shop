-- Ejecutar una vez en Supabase > SQL Editor, después de schema.sql
alter table public.orders add column if not exists delivered_at timestamptz;

create or replace function public.set_delivered_at() returns trigger language plpgsql as $$
begin
  if new.status = 'Entregado' and old.status <> 'Entregado' then new.delivered_at = now(); end if;
  return new;
end; $$;
drop trigger if exists orders_delivered_at on public.orders;
create trigger orders_delivered_at before update on public.orders for each row execute function public.set_delivered_at();

-- Freno básico contra pedidos falsos (no reemplaza un captcha)
create or replace function public.limit_orders() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from orders where phone = new.phone and status = 'Pendiente') >= 3 then
    raise exception 'Ya tienes 3 pedidos pendientes. Espera su confirmación.';
  end if;
  if (select count(*) from orders where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Hay demasiados pedidos en este momento. Intenta en unos minutos.';
  end if;
  return new;
end; $$;
drop trigger if exists orders_limit on public.orders;
create trigger orders_limit before insert on public.orders for each row execute function public.limit_orders();

-- Tiempo real
do $$ declare t text; begin
  foreach t in array array['products','product_variants','orders','order_items'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
