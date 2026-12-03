-- Keep shop inventory accurate across customer orders and admin cancellations.
do $migration$
declare v_checkout text; v_cancel text; v_old text; v_new text;
begin
  v_checkout := pg_get_functiondef('private.create_customer_checkout(uuid,uuid,jsonb,text,text)'::regprocedure);
  v_old := $old$    );
    insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note)$old$;
  v_new := $new$    );
    update public.shop_listings
      set stock_quantity = stock_quantity - v_line.quantity,
          status = case when stock_quantity - v_line.quantity <= 0 then 'out_of_stock'::public.listing_status else status end,
          is_available = case when stock_quantity - v_line.quantity <= 0 then false else is_available end
      where id = v_listing.id;
    insert into public.order_events(checkout_id,order_id,actor_id,event_type,to_status,note)$new$;
  if position('stock_quantity = stock_quantity - v_line.quantity' in v_checkout)=0 then
    v_checkout := replace(v_checkout,v_old,v_new);
    if position('stock_quantity = stock_quantity - v_line.quantity' in v_checkout)=0 then raise exception 'Could not patch checkout stock decrement safely'; end if;
    execute v_checkout;
  end if;
  v_cancel := pg_get_functiondef('private.admin_cancel_order(uuid,text)'::regprocedure);
  v_old := $old$  update public.orders set status='cancelled', shop_note=coalesce(v_note,shop_note) where id=p_order_id;$old$;
  v_new := $new$  update public.shop_listings l
    set stock_quantity=l.stock_quantity+oi.quantity,
        status=case when l.status='out_of_stock' then 'active'::public.listing_status else l.status end,
        is_available=case when l.status='out_of_stock' then true else l.is_available end
    from public.order_items oi
    where oi.order_id=p_order_id and oi.listing_id=l.id;
  update public.orders set status='cancelled', shop_note=coalesce(v_note,shop_note) where id=p_order_id;$new$;
  if position('stock_quantity=l.stock_quantity+oi.quantity' in v_cancel)=0 then
    v_cancel := replace(v_cancel,v_old,v_new);
    if position('stock_quantity=l.stock_quantity+oi.quantity' in v_cancel)=0 then raise exception 'Could not patch cancellation stock restoration safely'; end if;
    execute v_cancel;
  end if;
end
$migration$;
