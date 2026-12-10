create policy "admins read menu images" on storage.objects for select to authenticated
  using (bucket_id = 'menu-images' and (select public.has_any_role('{owner,manager}')));