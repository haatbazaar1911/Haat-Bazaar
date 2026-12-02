drop policy if exists "authenticated users can discover markets for shop applications" on public.markets;
create policy "authenticated users can discover markets for shop applications"
on public.markets for select to authenticated using (true);
