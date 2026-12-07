-- Admin content: banner images live under media/banners/. The product photo
-- policies are replaced by ones that cover both folders (admin only).

drop policy if exists "media: admin sube fotos de productos" on storage.objects;
drop policy if exists "media: admin actualiza fotos de productos" on storage.objects;
drop policy if exists "media: admin borra fotos de productos" on storage.objects;

create policy "media: admin sube imagenes" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] in ('products', 'banners') and public.is_admin());

create policy "media: admin actualiza imagenes" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] in ('products', 'banners') and public.is_admin())
  with check (bucket_id = 'media' and (storage.foldername(name))[1] in ('products', 'banners') and public.is_admin());

create policy "media: admin borra imagenes" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] in ('products', 'banners') and public.is_admin());
