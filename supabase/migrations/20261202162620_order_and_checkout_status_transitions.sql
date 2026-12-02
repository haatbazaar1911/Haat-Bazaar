create or replace function public.sync_checkout_status_from_orders() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_checkout uuid:=coalesce(new.checkout_id,old.checkout_id);v_total integer;v_active integer;v_delivered integer;v_pending integer;v_accepted integer;v_packing integer;v_ready integer;v_out integer;v_status public.checkout_status;
begin
 select count(*),count(*) filter(where status not in ('rejected','cancelled')),count(*) filter(where status='delivered'),count(*) filter(where status='pending'),count(*) filter(where status='accepted'),count(*) filter(where status='packing'),count(*) filter(where status in ('packed','assigned','picked_up','out_for_delivery','delivered','rejected','cancelled')),count(*) filter(where status='out_for_delivery')
 into v_total,v_active,v_delivered,v_pending,v_accepted,v_packing,v_ready,v_out from public.orders where checkout_id=v_checkout;
 if v_total=0 then return coalesce(new,old); end if;
 if v_active=0 then v_status:='cancelled'; elsif v_delivered=v_active then v_status:='completed'; elsif v_out>0 then v_status:='out_for_delivery'; elsif v_ready=v_total then v_status:='ready_for_delivery'; elsif v_packing>0 or v_accepted>0 then v_status:='preparing'; elsif v_accepted>0 and v_pending>0 then v_status:='partially_accepted'; else v_status:='placed'; end if;
 update public.checkouts set status=v_status where id=v_checkout; return coalesce(new,old);
end; $$;
drop trigger if exists sync_checkout_status on public.orders;
create trigger sync_checkout_status after insert or update of status on public.orders for each row execute function public.sync_checkout_status_from_orders();
create or replace function public.admin_assign_delivery(p_order_id uuid,p_partner_id uuid) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_delivery_id uuid;v_admin uuid:=auth.uid();v_checkout uuid;v_order_status public.order_status;
begin
 if not public.is_admin() then raise exception 'Admin access required.'; end if;
 if not exists(select 1 from public.profiles where id=p_partner_id and role='delivery_partner') then raise exception 'Selected account is not an approved delivery partner.'; end if;
 select checkout_id,status into v_checkout,v_order_status from public.orders where id=p_order_id for update;
 if v_checkout is null then raise exception 'Order not found.'; end if;
 if v_order_status<>'packed' then raise exception 'The shop must pack the order before delivery assignment.'; end if;
 update public.deliveries set partner_id=p_partner_id,status='assigned',assigned_at=now() where order_id=p_order_id returning id into v_delivery_id;
 if v_delivery_id is null then raise exception 'Delivery record not found.'; end if;
 update public.orders set status='assigned' where id=p_order_id;
 insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note) values(v_checkout,p_order_id,v_admin,'delivery_assigned','assigned','Admin assigned a delivery partner.');
 insert into public.admin_audit_logs(admin_id,action,entity_type,entity_id,after_data) values(v_admin,'assign_delivery','order',p_order_id,jsonb_build_object('partner_id',p_partner_id));
 return v_delivery_id;
end; $$;
create or replace function public.partner_update_delivery(target_order uuid,next_status text,note text default null,collected_amount numeric default null) returns void language plpgsql security definer set search_path='' as $$
declare current_delivery public.deliveries%rowtype;v_checkout uuid;v_order_status public.order_status;
begin
 select * into current_delivery from public.deliveries where order_id=target_order and partner_id=auth.uid() for update;
 if not found then raise exception 'Assigned delivery not found' using errcode='42501'; end if;
 if not ((current_delivery.status='assigned' and next_status='picked_up') or (current_delivery.status='picked_up' and next_status='out_for_delivery') or (current_delivery.status='out_for_delivery' and next_status='delivered') or (current_delivery.status in ('assigned','picked_up','out_for_delivery') and next_status='failed')) then raise exception 'Invalid delivery status transition'; end if;
 if collected_amount is not null and collected_amount<0 then raise exception 'Collected amount cannot be negative'; end if;
 update public.deliveries set status=next_status,delivery_note=coalesce(note,delivery_note),picked_up_at=case when next_status='picked_up' then now() else picked_up_at end,delivered_at=case when next_status='delivered' then now() else delivered_at end,cod_collected=case when collected_amount is null then cod_collected else collected_amount end where id=current_delivery.id;
 select checkout_id into v_checkout from public.orders where id=target_order;
 if next_status in ('picked_up','out_for_delivery','delivered') then v_order_status:=next_status::public.order_status;update public.orders set status=v_order_status where id=target_order;end if;
 insert into public.order_events(checkout_id,order_id,actor_id,event_type,from_status,to_status,note) values(v_checkout,target_order,auth.uid(),'delivery_status_change',current_delivery.status,next_status,note);
end; $$;
revoke all on function public.sync_checkout_status_from_orders() from public,anon,authenticated;
revoke all on function public.admin_assign_delivery(uuid,uuid) from public,anon;
grant execute on function public.admin_assign_delivery(uuid,uuid) to authenticated;