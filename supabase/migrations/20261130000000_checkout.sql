-- Checkout: datos del cliente en el pedido y creación atómica de pedidos

alter table public.orders
  add column customer_name text,
  add column phone text,
  add column business_name text; -- razón social (solo factura)

-- Crea un pedido "pending" validando productos, precios y stock en una sola
-- transacción. Los precios SIEMPRE se toman de la base de datos, nunca del
-- navegador. Solo la llama el servidor (service_role) desde /api/checkout.
--
-- p_order: { email, customer_name, phone, document_type, document_number,
--            business_name, shipping_address, shipping_cents,
--            expected_subtotal_cents, user_id }
-- p_items: [{ product_id, quantity }, ...]
create function public.create_order(p_order jsonb, p_items jsonb)
returns table (order_id uuid, subtotal_cents int, shipping_cents int, total_cents int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_subtotal int := 0;
  v_shipping int := coalesce((p_order ->> 'shipping_cents')::int, 0);
  v_requested int;
  v_found int;
  r record;
begin
  v_requested := jsonb_array_length(p_items);
  if v_requested = 0 then
    raise exception 'carrito vacío' using errcode = '22023';
  end if;

  -- Todos los productos deben existir y estar publicados
  select count(*) into v_found
  from public.products p
  join jsonb_to_recordset(p_items) as i(product_id bigint, quantity int) on i.product_id = p.id
  where p.is_published;

  if v_found <> v_requested then
    raise exception 'producto no disponible' using errcode = 'P0002';
  end if;

  -- "for update" bloquea las filas para que dos compras simultáneas no
  -- lean el mismo stock
  for r in
    select p.id, p.name, p.price_cents, p.stock, i.quantity
    from public.products p
    join jsonb_to_recordset(p_items) as i(product_id bigint, quantity int) on i.product_id = p.id
    order by p.id
    for update of p
  loop
    if r.quantity < 1 or r.quantity > r.stock then
      raise exception 'stock insuficiente: %', r.name using errcode = 'P0001';
    end if;
    v_subtotal := v_subtotal + r.price_cents * r.quantity;
  end loop;

  -- El servidor calculó el envío con este subtotal; si un precio cambió entre
  -- medio, se rechaza para que el cliente vea el monto correcto
  if v_subtotal <> (p_order ->> 'expected_subtotal_cents')::int then
    raise exception 'los precios cambiaron' using errcode = 'P0003';
  end if;

  insert into public.orders (
    user_id, email, customer_name, phone, status, document_type, document_number,
    business_name, shipping_address, subtotal_cents, shipping_cents, total_cents
  )
  values (
    nullif(p_order ->> 'user_id', '')::uuid,
    p_order ->> 'email',
    p_order ->> 'customer_name',
    p_order ->> 'phone',
    'pending',
    p_order ->> 'document_type',
    p_order ->> 'document_number',
    nullif(p_order ->> 'business_name', ''),
    coalesce(p_order -> 'shipping_address', '{}'::jsonb),
    v_subtotal,
    v_shipping,
    v_subtotal + v_shipping
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name, unit_price_cents, quantity)
  select v_order_id, p.id, p.name, p.price_cents, i.quantity
  from public.products p
  join jsonb_to_recordset(p_items) as i(product_id bigint, quantity int) on i.product_id = p.id;

  -- El stock se descuenta al confirmarse el pago (webhook), no aquí

  return query select v_order_id, v_subtotal, v_shipping, v_subtotal + v_shipping;
end;
$$;

revoke execute on function public.create_order(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb) to service_role;
