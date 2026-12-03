-- Enable live order-created alerts for shop dashboards.
alter publication supabase_realtime add table public.orders;
