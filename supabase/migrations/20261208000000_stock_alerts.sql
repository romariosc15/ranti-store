-- "Avísame cuando llegue": visitors leave their email on a sold-out product
-- and get one email when it is back in stock. The store server writes and
-- reads this table with the secret key; staff can only look at it.

create table public.stock_alerts (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  email text not null check (char_length(email) between 3 and 254),
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unique (product_id, email)
);

-- The scheduled task looks for pending alerts
create index stock_alerts_pending_idx on public.stock_alerts (product_id) where notified_at is null;

alter table public.stock_alerts enable row level security;

create policy "stock_alerts: staff ve" on public.stock_alerts
  for select using (public.is_staff());

grant select on public.stock_alerts to authenticated;
grant select, insert, update, delete on public.stock_alerts to service_role;
grant usage, select on sequence public.stock_alerts_id_seq to service_role;

-- The demo resets every night: visitors' alerts go away with the rest of
-- their data (same time as reset_demo, 03:00 in Lima)
select cron.unschedule('reset-stock-alerts') where exists (select 1 from cron.job where jobname = 'reset-stock-alerts');
select cron.schedule('reset-stock-alerts', '0 8 * * *', 'delete from public.stock_alerts');
