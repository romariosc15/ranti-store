-- Permisos explícitos para la Data API.
-- Los proyectos nuevos de Supabase ya no otorgan acceso automático a las
-- tablas de "public". Aquí se concede solo lo necesario; las políticas RLS
-- siguen decidiendo QUÉ filas ve o modifica cada usuario.

grant usage on schema public to anon, authenticated, service_role;

-- Catálogo y contenido: lectura pública; escritura solo para usuarios
-- autenticados (y RLS la restringe a admin)
grant select on public.categories, public.brands, public.products, public.banners to anon, authenticated;
grant insert, update, delete on public.categories, public.brands, public.products, public.banners to authenticated;

-- Perfiles: cada usuario lee el suyo y solo puede cambiar su nombre
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Pedidos: lectura de los propios (o todos para el equipo); solo admin actualiza
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;

-- Funciones usadas dentro de las políticas RLS
grant execute on function public.current_role_name() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;

-- Analíticas del panel (la función valida además que sea admin o demo_admin)
grant execute on function public.admin_kpis(int) to authenticated;
grant execute on function public.admin_sales_by_day(int) to authenticated;
grant execute on function public.admin_top_products(int, int) to authenticated;

-- El servidor (clave secreta) accede a todo; create_order ya tiene su grant
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
