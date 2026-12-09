-- Low-stock email to the store. The scheduled task (server/tasks/stock/low.ts)
-- remembers here which products it already reported, so each product is
-- reported once each time it runs low. Only the server uses this table.

create table public.low_stock_notices (
  product_id bigint primary key references public.products (id) on delete cascade,
  notified_at timestamptz not null default now()
);

alter table public.low_stock_notices enable row level security;

grant select, insert, update, delete on public.low_stock_notices to service_role;

-- Sample "Avísame cuando llegue" requests on sold-out products, so the panel
-- shows how many people are waiting. Visitors' requests are wiped every day,
-- so the daily job seeds them again right after.
create or replace function public.seed_demo_stock_alerts()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.stock_alerts (product_id, email, created_at)
  select p.id, format('cliente%s.%s@ejemplo.pe', p.id, n), now() - make_interval(hours => n * 9)
  from (
    select id, row_number() over (order by id) as rank
    from public.products
    where is_published and stock = 0
    order by id
    limit 3
  ) p
  cross join lateral generate_series(1, 4 - p.rank::int) n
  on conflict (product_id, email) do nothing;
$$;

revoke execute on function public.seed_demo_stock_alerts() from public, anon, authenticated;
grant execute on function public.seed_demo_stock_alerts() to service_role;

select cron.unschedule('reset-stock-alerts') where exists (select 1 from cron.job where jobname = 'reset-stock-alerts');
select cron.schedule('reset-stock-alerts', '0 8 * * *', 'delete from public.stock_alerts; select public.seed_demo_stock_alerts();');

-- Seed now if nobody is waiting yet
do $$
begin
  if not exists (select 1 from public.stock_alerts where notified_at is null) then
    perform public.seed_demo_stock_alerts();
  end if;
end;
$$;
