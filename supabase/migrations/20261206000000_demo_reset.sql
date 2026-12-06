-- Nightly demo reset (option B): clears what visitors create and regenerates
-- the sample orders with recent dates, so the demo always looks tidy and the
-- dashboard always shows activity. The catalog and the content edited from the
-- admin panel (products, categories, brands, banners, FAQs, profiles) are kept.

create extension if not exists pg_cron;

create or replace function public.reset_demo(sample_orders int default 60)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  departments text[] := array['Lima', 'Lima', 'Lima', 'Callao', 'Arequipa', 'Cusco', 'La Libertad', 'Piura', 'Junín', 'Lambayeque'];
  districts text[] := array['Miraflores', 'San Isidro', 'Surco', 'Los Olivos', 'San Miguel', 'La Molina'];
  providers text[] := array['culqi', 'izipay', 'mercadopago'];
  product_ids bigint[];
  p record;
  n int;
  qty int;
  department text;
  age interval;
  order_status text;
  subtotal int;
  shipping int;
  new_order_id uuid;
begin
  -- 1. Data created by visitors (and the previous sample orders)
  delete from public.orders; -- order_items go away through ON DELETE CASCADE
  delete from public.contact_messages;
  delete from public.complaints;
  delete from public.newsletter_subscribers;

  alter table public.order_items alter column id restart with 1;
  alter table public.contact_messages alter column id restart with 1;
  alter table public.complaints alter column id restart with 1;
  alter table public.newsletter_subscribers alter column id restart with 1;

  -- 2. Sample orders spread over the last 30 days (about two per day)
  select array_agg(id order by id) into product_ids
  from public.products
  where is_published;

  if product_ids is null then
    return;
  end if;

  for n in 1..sample_orders loop
    select id, name, price_cents into p
    from public.products
    where id = product_ids[1 + ((n * 7) % array_length(product_ids, 1))];

    qty := case when p.price_cents < 30000 and n % 3 = 0 then 2 else 1 end;
    department := departments[1 + (n % array_length(departments, 1))];
    age := make_interval(hours => n * 11 + (n % 5));

    -- Recent orders are still in progress; older ones were delivered
    order_status := case
      when n % 9 = 0 then 'cancelled'
      when age < interval '2 days' then (array['pending', 'paid'])[1 + n % 2]
      when age < interval '7 days' then 'shipped'
      else 'delivered'
    end;

    -- Same rule as shared/utils/shipping.ts
    subtotal := p.price_cents * qty;
    shipping := case
      when subtotal >= 50000 then 0
      when department in ('Lima', 'Callao') then 1500
      else 2500
    end;

    insert into public.orders (
      email, customer_name, status, document_type, shipping_address,
      subtotal_cents, shipping_cents, total_cents, payment_provider, created_at
    )
    values (
      'cliente' || (n % 18) || '@ejemplo.pe',
      'Cliente ' || (n % 18),
      order_status,
      case when n % 6 = 0 then 'factura' else 'boleta' end,
      jsonb_build_object(
        'departamento', department,
        'provincia', department,
        'distrito', case when department = 'Lima' then districts[1 + (n % array_length(districts, 1))] else department end
      ),
      subtotal,
      shipping,
      subtotal + shipping,
      providers[1 + (n % 3)],
      now() - age
    )
    returning id into new_order_id;

    insert into public.order_items (order_id, product_id, product_name, unit_price_cents, quantity)
    values (new_order_id, p.id, p.name, p.price_cents, qty);
  end loop;
end;
$$;

-- Only the database itself (pg_cron runs as postgres) and the server may run it
revoke execute on function public.reset_demo(int) from public, anon, authenticated;
grant execute on function public.reset_demo(int) to service_role;

-- Every day at 08:00 UTC = 03:00 in Lima (UTC-5 all year round)
select cron.unschedule('reset-demo') where exists (select 1 from cron.job where jobname = 'reset-demo');
select cron.schedule('reset-demo', '0 8 * * *', 'select public.reset_demo()');
