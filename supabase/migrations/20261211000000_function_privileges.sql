-- Least privilege for functions. Postgres grants EXECUTE to PUBLIC by
-- default, so the earlier "revoke ... from anon" did not take effect: anon
-- still inherited it through PUBLIC. None of this was exploitable (the admin
-- functions check is_staff() inside), but nobody should be able to call what
-- they do not need.

-- Dashboard: staff only (checked again inside each function)
revoke execute on function public.admin_kpis(int) from public, anon;
revoke execute on function public.admin_kpis_previous(int) from public, anon;
revoke execute on function public.admin_sales_by_day(int) from public, anon;
revoke execute on function public.admin_top_products(int, int) from public, anon;
grant execute on function public.admin_kpis(int) to authenticated;
grant execute on function public.admin_kpis_previous(int) to authenticated;
grant execute on function public.admin_sales_by_day(int) to authenticated;
grant execute on function public.admin_top_products(int, int) to authenticated;

-- Trigger functions: only fired by the database, never called through the API
-- (Postgres checks EXECUTE when the trigger is created, not when it fires)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.orders_on_status_change() from public, anon, authenticated;
revoke execute on function public.protect_demo_account() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- Internal helper of the orders trigger (the browser has its own copy of the rules)
revoke execute on function public.order_status_allowed(text, text) from public, anon, authenticated;

-- current_role_name, is_admin and is_staff stay callable by anon and
-- authenticated: the RLS policies call them for every request.
