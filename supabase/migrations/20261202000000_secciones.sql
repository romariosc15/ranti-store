-- Informational sections: contact messages, Libro de Reclamaciones (complaints
-- book) and FAQs. Messages and complaints are only created by the server
-- (endpoints using service_role); staff manage them from the admin panel.

-- ---------------------------------------------------------------------------
-- Contact form messages
-- ---------------------------------------------------------------------------
create table public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  phone text,
  subject text not null check (subject in ('ventas', 'pedido', 'garantia', 'otro')),
  message text not null,
  status text not null default 'nuevo' check (status in ('nuevo', 'leido', 'respondido')),
  created_at timestamptz not null default now()
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

create policy "contact: equipo lee" on public.contact_messages
  for select using (public.is_staff());
create policy "contact: admin actualiza" on public.contact_messages
  for update using (public.is_admin()) with check (public.is_admin());

grant select on public.contact_messages to authenticated;
grant update (status) on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;

-- ---------------------------------------------------------------------------
-- Virtual Libro de Reclamaciones (Peruvian Consumer Protection and Defense
-- Code - Law 29571 and its regulations). Fields of the complaint sheet.
-- ---------------------------------------------------------------------------
create table public.complaints (
  id bigint generated always as identity primary key,
  -- Sequential number shown to the consumer: LR-000001
  code text generated always as ('LR-' || lpad(id::text, 6, '0')) stored unique,
  -- 1. Complaining consumer
  consumer_name text not null,
  document_type text not null check (document_type in ('DNI', 'CE', 'PASAPORTE', 'RUC')),
  document_number text not null,
  address text not null,
  phone text,
  email text not null,
  guardian_name text, -- parent or guardian, if the consumer is a minor
  -- 2. Purchased product or service
  item_type text not null check (item_type in ('producto', 'servicio')),
  item_description text not null,
  order_reference text, -- order number, if any
  claimed_amount_cents int check (claimed_amount_cents is null or claimed_amount_cents >= 0),
  -- 3. Details
  claim_type text not null check (claim_type in ('reclamo', 'queja')),
  detail text not null,
  consumer_request text not null,
  -- 4. Seller response
  status text not null default 'recibido' check (status in ('recibido', 'en_revision', 'respondido')),
  provider_response text,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

create index complaints_created_idx on public.complaints (created_at desc);

alter table public.complaints enable row level security;

create policy "complaints: equipo lee" on public.complaints
  for select using (public.is_staff());
create policy "complaints: admin responde" on public.complaints
  for update using (public.is_admin()) with check (public.is_admin());

grant select on public.complaints to authenticated;
grant update (status, provider_response, responded_at) on public.complaints to authenticated;
grant all on public.complaints to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- FAQs (also the knowledge base for the future chatbot)
-- ---------------------------------------------------------------------------
create table public.faqs (
  id bigint generated always as identity primary key,
  category text not null,
  question text not null,
  answer text not null,
  sort_order int not null default 0,
  is_published boolean not null default true
);

alter table public.faqs enable row level security;

create policy "faqs: lectura publica" on public.faqs
  for select using (is_published or public.is_staff());
create policy "faqs: admin escribe" on public.faqs for all
  using (public.is_admin()) with check (public.is_admin());

grant select on public.faqs to anon, authenticated;
grant insert, update, delete on public.faqs to authenticated;
grant all on public.faqs to service_role;
