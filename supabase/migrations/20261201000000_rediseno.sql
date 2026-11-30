-- Rediseño: imágenes de categorías, ubicación de banners y newsletter

-- Las rutas de imagen son relativas al bucket público "media" de Storage
-- (p. ej. 'categories/laptops.webp'); la app arma la URL completa.
alter table public.categories add column image_url text;

-- hero: carrusel principal de la portada. promo: tarjetas secundarias.
alter table public.banners
  add column placement text not null default 'hero' check (placement in ('hero', 'promo')),
  add column eyebrow text; -- etiqueta corta sobre el título, p. ej. "20% dscto."

-- Suscriptores del newsletter. Solo el servidor inserta (endpoint con
-- service_role); el equipo puede verlos desde el panel.
create table public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.newsletter_subscribers enable row level security;

create policy "newsletter: equipo lee" on public.newsletter_subscribers
  for select using (public.is_staff());

grant select on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;
