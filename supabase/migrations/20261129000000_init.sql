-- Ranti Store: esquema inicial
-- Montos en céntimos de sol (PEN), IGV incluido.

-- ---------------------------------------------------------------------------
-- Perfiles y roles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'customer'
    check (role in ('customer', 'admin', 'demo_admin')),
  created_at timestamptz not null default now()
);

comment on column public.profiles.role is
  'customer: cliente. admin: control total. demo_admin: ve el panel en solo lectura (cuenta de demostración).';

-- Crea el perfil automáticamente al registrarse
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.current_role_name()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(public.current_role_name() = 'admin', false);
$$;

-- admin o demo_admin: pueden ver el panel
create function public.is_staff()
returns boolean
language sql
stable
as $$
  select coalesce(public.current_role_name() in ('admin', 'demo_admin'), false);
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Catálogo
-- ---------------------------------------------------------------------------
create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text,
  sort_order int not null default 0
);

create table public.brands (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null
);

create table public.products (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text,
  category_id bigint references public.categories (id) on delete set null,
  brand_id bigint references public.brands (id) on delete set null,
  price_cents int not null check (price_cents >= 0),
  compare_at_cents int check (compare_at_cents is null or compare_at_cents >= 0),
  stock int not null default 0 check (stock >= 0),
  specs jsonb not null default '{}'::jsonb,
  images text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_category_idx on public.products (category_id);
create index products_brand_idx on public.products (brand_id);
create index products_published_idx on public.products (is_published);

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Contenido editable (portada)
-- ---------------------------------------------------------------------------
create table public.banners (
  id bigint generated always as identity primary key,
  title text not null,
  subtitle text,
  image_url text,
  image_alt text,
  link text,
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded')),
  -- Comprobante SUNAT: boleta (DNI) o factura (RUC)
  document_type text not null default 'boleta' check (document_type in ('boleta', 'factura')),
  document_number text,
  shipping_address jsonb not null default '{}'::jsonb, -- departamento, provincia, distrito, direccion
  subtotal_cents int not null check (subtotal_cents >= 0),
  shipping_cents int not null default 0 check (shipping_cents >= 0),
  total_cents int not null check (total_cents >= 0),
  payment_provider text, -- culqi, izipay, mercadopago
  payment_reference text,
  created_at timestamptz not null default now()
);

create index orders_user_idx on public.orders (user_id);
create index orders_created_idx on public.orders (created_at);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete set null,
  product_name text not null, -- copia del nombre al momento de la compra
  unit_price_cents int not null check (unit_price_cents >= 0),
  quantity int not null check (quantity > 0)
);

create index order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------------
-- Seguridad por filas (RLS)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.banners enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Perfiles: cada usuario ve el suyo; el equipo ve todos.
create policy "profiles: ver el propio" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
-- Solo se puede editar el nombre (el rol no; ver grants abajo)
create policy "profiles: editar el propio" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (full_name) on public.profiles to authenticated;

-- Catálogo y contenido: lectura pública de lo publicado; admin edita.
create policy "categories: lectura publica" on public.categories for select using (true);
create policy "categories: admin escribe" on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

create policy "brands: lectura publica" on public.brands for select using (true);
create policy "brands: admin escribe" on public.brands for all
  using (public.is_admin()) with check (public.is_admin());

create policy "products: lectura publica" on public.products
  for select using (is_published or public.is_staff());
create policy "products: admin escribe" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

create policy "banners: lectura publica" on public.banners
  for select using (is_active or public.is_staff());
create policy "banners: admin escribe" on public.banners for all
  using (public.is_admin()) with check (public.is_admin());

-- Pedidos: el cliente ve los suyos; el equipo ve todos; solo admin modifica.
-- La creación de pedidos se hará desde el servidor (checkout + webhook de pago).
create policy "orders: ver" on public.orders
  for select using (user_id = auth.uid() or public.is_staff());
create policy "orders: admin actualiza" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

create policy "order_items: ver" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())
    )
  );

-- ---------------------------------------------------------------------------
-- Analíticas para el panel (solo equipo)
-- ---------------------------------------------------------------------------
create function public.admin_kpis(days int default 30)
returns table (
  revenue_cents bigint,
  orders_count bigint,
  avg_ticket_cents bigint,
  customers_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'no autorizado' using errcode = '42501';
  end if;

  return query
  select
    coalesce(sum(o.total_cents), 0)::bigint,
    count(*)::bigint,
    coalesce(avg(o.total_cents), 0)::bigint,
    count(distinct o.email)::bigint
  from public.orders o
  where o.status in ('paid', 'shipped', 'delivered')
    and o.created_at >= now() - make_interval(days => days);
end;
$$;

create function public.admin_sales_by_day(days int default 30)
returns table (day date, revenue_cents bigint, orders_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'no autorizado' using errcode = '42501';
  end if;

  return query
  select
    d::date,
    coalesce(sum(o.total_cents), 0)::bigint,
    count(o.id)::bigint
  from generate_series(current_date - (days - 1), current_date, interval '1 day') d
  left join public.orders o
    on o.created_at::date = d::date
    and o.status in ('paid', 'shipped', 'delivered')
  group by d
  order by d;
end;
$$;

create function public.admin_top_products(days int default 30, max_rows int default 5)
returns table (product_name text, units bigint, revenue_cents bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'no autorizado' using errcode = '42501';
  end if;

  return query
  select
    oi.product_name,
    sum(oi.quantity)::bigint,
    sum(oi.quantity * oi.unit_price_cents)::bigint
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where o.status in ('paid', 'shipped', 'delivered')
    and o.created_at >= now() - make_interval(days => days)
  group by oi.product_name
  order by 3 desc
  limit max_rows;
end;
$$;

revoke execute on function public.admin_kpis(int) from anon;
revoke execute on function public.admin_sales_by_day(int) from anon;
revoke execute on function public.admin_top_products(int, int) from anon;
