-- Explicit privileges for the Data API.
-- New Supabase projects no longer grant automatic access to the tables in
-- "public". Only what is needed is granted here; RLS policies still decide
-- WHICH rows each user can read or change.

grant usage on schema public to anon, authenticated, service_role;

-- Catalog and content: public read; write access only for authenticated
-- users (and RLS restricts it to admin)
grant select on public.categories, public.brands, public.products, public.banners to anon, authenticated;
grant insert, update, delete on public.categories, public.brands, public.products, public.banners to authenticated;

-- Profiles: each user reads their own and can only change their name
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Orders: read your own (or all for staff); only admin updates
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;

-- Functions used inside the RLS policies
grant execute on function public.current_role_name() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;

-- Admin panel analytics (the function also checks for admin or demo_admin)
grant execute on function public.admin_kpis(int) to authenticated;
grant execute on function public.admin_sales_by_day(int) to authenticated;
grant execute on function public.admin_top_products(int, int) to authenticated;

-- The server (secret key) can access everything; create_order already has its grant
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
