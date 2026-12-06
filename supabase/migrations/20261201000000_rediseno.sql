-- Redesign: category images, banner placement and newsletter

-- Image paths are relative to the public "media" Storage bucket
-- (e.g. 'categories/laptops.webp'); the app builds the full URL.
alter table public.categories add column image_url text;

-- hero: main home page carousel. promo: secondary cards.
alter table public.banners
  add column placement text not null default 'hero' check (placement in ('hero', 'promo')),
  add column eyebrow text; -- short label above the title, e.g. "20% dscto."

-- Newsletter subscribers. Only the server inserts (endpoint using
-- service_role); staff can see them from the admin panel.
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
