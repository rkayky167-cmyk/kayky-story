create policy "product images read anon" on storage.objects for select to anon using (bucket_id = 'products');
create policy "product images read auth" on storage.objects for select to authenticated using (bucket_id = 'products');
create policy "product images insert" on storage.objects for insert to authenticated with check (bucket_id = 'products' and (select public.has_role((select auth.uid()),'admin')));
create policy "product images update" on storage.objects for update to authenticated using (bucket_id = 'products' and (select public.has_role((select auth.uid()),'admin')));
create policy "product images delete" on storage.objects for delete to authenticated using (bucket_id = 'products' and (select public.has_role((select auth.uid()),'admin')));