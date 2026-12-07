-- Admin product photos: the "media" bucket was created by hand (public read).
-- Here we make it reproducible and let admins upload, replace and delete
-- files under products/. demo_admin is not admin, so it cannot write.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "media: admin sube fotos de productos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'products' and public.is_admin());

create policy "media: admin actualiza fotos de productos" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'products' and public.is_admin())
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'products' and public.is_admin());

create policy "media: admin borra fotos de productos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'products' and public.is_admin());
