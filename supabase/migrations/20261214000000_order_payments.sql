-- Online payments (Mercado Pago). payment_provider and payment_reference (the
-- Mercado Pago order id) already exist; these columns track the attempts.
-- Only the server (service_role) writes them: "authenticated" can update
-- nothing but orders.status.

alter table public.orders
  add column payment_state text
    check (payment_state in ('processing', 'in_review', 'rejected', 'approved', 'refunded')),
  -- Also works as an optimistic lock: an attempt only starts if nobody else
  -- increased the counter, so two tabs cannot charge the same order twice
  add column payment_attempts int not null default 0,
  add column payment_started_at timestamptz;
