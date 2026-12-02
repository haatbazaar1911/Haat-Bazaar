create index if not exists notifications_user_created_idx on public.notifications(user_id,created_at desc);
create or replace function public.notify_order_event() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_customer uuid;v_shop uuid;v_title text;v_body text;
begin
 if new.event_type='order_placed' then
  select c.customer_id,o.shop_id into v_customer,v_shop from public.orders o join public.checkouts c on c.id=o.checkout_id where o.id=new.order_id;
  if v_customer is not null then insert into public.notifications(user_id,title,body) values(v_customer,'ऑर्डर दर्ज हुआ','आपका ऑर्डर सफलतापूर्वक दर्ज हो गया है। भुगतान डिलीवरी पर होगा।'); end if;
  if v_shop is not null then insert into public.notifications(user_id,title,body) select sm.user_id,'नया ऑर्डर मिला','आपकी दुकान पर नया ऑर्डर आया है। कृपया स्वीकार या अस्वीकार करें।' from public.shop_members sm where sm.shop_id=v_shop; end if;
 elsif new.event_type in ('shop_status_change','delivery_status_change','delivery_assigned') then
  select c.customer_id into v_customer from public.orders o join public.checkouts c on c.id=o.checkout_id where o.id=new.order_id;
  if v_customer is not null then
   v_title:=case when new.event_type='shop_status_change' then 'ऑर्डर की स्थिति बदली' when new.event_type='delivery_assigned' then 'डिलीवरी पार्टनर नियुक्त' else 'डिलीवरी अपडेट' end;
   v_body:=case when new.to_status is null then 'आपके ऑर्डर में नया अपडेट है।' else 'आपके ऑर्डर की नई स्थिति: '||new.to_status end;
   insert into public.notifications(user_id,title,body) values(v_customer,v_title,v_body);
  end if;
 end if;
 return new;
end; $$;
drop trigger if exists order_event_notifications on public.order_events;
create trigger order_event_notifications after insert on public.order_events for each row execute function public.notify_order_event();