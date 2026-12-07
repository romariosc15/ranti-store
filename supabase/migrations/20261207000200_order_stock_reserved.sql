-- Only return stock that was actually taken. Sample orders from reset_demo()
-- (and any order created as already paid) never deducted stock, so cancelling
-- them must not add units back to the inventory.

alter table public.orders
  add column stock_reserved boolean not null default false;

create or replace function public.orders_on_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  if new.status = old.status then
    return new;
  end if;

  if not public.order_status_allowed(old.status, new.status) then
    raise exception 'cambio de estado no permitido: % -> %', old.status, new.status
      using errcode = 'P0004';
  end if;

  if old.status = 'pending' and new.status = 'paid' then
    for r in
      select p.id, p.name, p.stock, oi.quantity
      from public.order_items oi
      join public.products p on p.id = oi.product_id
      where oi.order_id = new.id
      order by p.id
      for update of p
    loop
      if r.quantity > r.stock then
        raise exception 'stock insuficiente: %', r.name using errcode = 'P0001';
      end if;
      update public.products set stock = stock - r.quantity where id = r.id;
    end loop;
    new.stock_reserved := true;
  elsif old.status = 'paid' and new.status in ('cancelled', 'refunded') and old.stock_reserved then
    update public.products p
    set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = new.id and oi.product_id = p.id;
    new.stock_reserved := false;
  end if;

  new.status_changed_at := now();
  return new;
end;
$$;
