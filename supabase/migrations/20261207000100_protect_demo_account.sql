-- The demo account's credentials are public (the "Usar cuenta demo" button).
-- Anyone signed in as demo could call the Auth API directly and change its
-- password or email, locking every other visitor out. The pages already block
-- it; this trigger makes the database reject it too.
--
-- To change the demo account on purpose, run in the SQL editor:
--   begin;
--   set local ranti.allow_demo_change = 'on';
--   update auth.users set ... where email = 'demo@ranti.pe';
--   commit;

create function public.protect_demo_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(current_setting('ranti.allow_demo_change', true), '') = 'on' then
    return new;
  end if;

  if exists (select 1 from public.profiles where id = old.id and role = 'demo_admin')
    and (
      new.encrypted_password is distinct from old.encrypted_password
      or new.email is distinct from old.email
      or coalesce(new.email_change, '') is distinct from coalesce(old.email_change, '')
    )
  then
    raise exception 'la cuenta demo no se puede modificar' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke execute on function public.protect_demo_account() from public, anon, authenticated;

create trigger protect_demo_account
  before update on auth.users
  for each row execute function public.protect_demo_account();
