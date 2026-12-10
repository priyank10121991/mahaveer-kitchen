drop policy "anyone reads restaurant" on public.restaurants;
revoke select on public.restaurants from anon;
create policy "staff read restaurant" on public.restaurants for select to authenticated
  using ((select public.has_any_role('{owner,manager,kitchen,waiter,cashier}')));

drop policy "anyone reads" on public.menu_items;
create policy "public reads dishes in visible categories" on public.menu_items for select to anon
  using (category_id in (select c.id from public.menu_categories c where c.is_active));
create policy "signed-in read visible dishes, staff read all" on public.menu_items for select to authenticated
  using (category_id in (select c.id from public.menu_categories c where c.is_active)
    or (select public.has_any_role('{owner,manager,kitchen,waiter,cashier}')));