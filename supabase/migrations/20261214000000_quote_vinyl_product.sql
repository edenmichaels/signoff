-- Quote lines can name the vinyl product their vinyl m² is priced from.
alter table public.quote_lines add column vinyl_product_id uuid;
alter table public.quote_lines
  add constraint quote_lines_vinyl_product_fk foreign key (vinyl_product_id, shop_id)
  references public.products(id, shop_id) on delete set null (vinyl_product_id);
