create or replace function public.sync_checkout_status_from_orders()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_checkout uuid:=new.checkout_id;v_total integer;v_active integer;v_delivered integer;v_pending integer;v_accepted integer;v_packing integer;v_ready integer;v_out integer;v_status public.checkout_status;
begin
 select count(*),count(*) filter(where status not in ('rejected','cancelled')),count(*) filter(where status='delivered'),count(*) filter(where status='pending'),count(*) filter(where status='accepted'),count(*) filter(where status='packing'),count(*) filter(where status in ('packed','assigned','picked_up','out_for_delivery','delivered','rejected','cancelled')),count(*) filter(where status='out_for_delivery')
 into v_total,v_active,v_delivered,v_pending,v_accepted,v_packing,v_ready,v_out from public.orders where checkout_id=v_checkout;
 if v_total=0 then return new; end if;
 if v_active=0 then v_status:='cancelled'; elsif v_delivered=v_active then v_status:='completed'; elsif v_out>0 then v_status:='out_for_delivery'; elsif v_ready=v_total then v_status:='ready_for_delivery'; elsif v_accepted>0 and v_pending>0 then v_status:='partially_accepted'; elsif v_packing>0 or v_accepted>0 then v_status:='preparing'; else v_status:='placed'; end if;
 update public.checkouts set status=v_status where id=v_checkout;
 return new;
end; $$;