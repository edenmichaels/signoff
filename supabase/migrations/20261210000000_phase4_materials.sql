-- Phase 4: material categories, suppliers, products, job material lists (rack check), supplier orders.

create type public.material_group as enum ('films', 'rigid', 'lengths', 'illumination', 'hardware');
create type public.sold_by as enum ('roll', 'sheet', 'length', 'unit');
create type public.price_unit as enum ('per_lm', 'per_roll', 'per_sheet', 'per_length', 'per_unit');
create type public.indoor_outdoor as enum ('indoor', 'outdoor', 'both');
create type public.film_type as enum ('cast', 'calendered');
create type public.supplier_source as enum ('manual', 'directory');
create type public.order_status as enum ('draft', 'sent', 'received');
create type public.order_channel as enum ('email', 'phone');

-- ---------------------------------------------------------------- settings
alter table public.shops add column kerf_mm numeric(5,2) not null default 3 check (kerf_mm >= 0 and kerf_mm <= 20);
alter table public.jobs add column is_outdoor boolean not null default true;
alter table public.jobs add column is_curved boolean not null default false; -- curved surface or vehicle

-- ---------------------------------------------------------------- categories
create table public.material_categories (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  "group" public.material_group not null,
  sold_by public.sold_by not null,
  default_waste_pct numeric(5,2) not null default 10 check (default_waste_pct >= 0 and default_waste_pct <= 100),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, name),
  unique (id, shop_id)
);
create trigger material_categories_updated_at before update on public.material_categories
  for each row execute function public.set_updated_at();

create or replace function public.add_default_categories(p_shop uuid)
returns void language sql security definer set search_path = '' as $$
  insert into public.material_categories (shop_id, name, "group", sold_by, default_waste_pct, sort) values
    (p_shop, 'Vinyl', 'films', 'roll', 15, 1),
    (p_shop, 'Print media', 'films', 'roll', 10, 2),
    (p_shop, 'Laminates', 'films', 'roll', 10, 3),
    (p_shop, 'Wrap films', 'films', 'roll', 20, 4),
    (p_shop, 'Window films', 'films', 'roll', 15, 5),
    (p_shop, 'Application tape', 'films', 'roll', 10, 6),
    (p_shop, 'Magnetic sheet', 'films', 'roll', 10, 7),
    (p_shop, 'ACM', 'rigid', 'sheet', 0, 8),
    (p_shop, 'Acrylic', 'rigid', 'sheet', 0, 9),
    (p_shop, 'Polycarbonate', 'rigid', 'sheet', 0, 10),
    (p_shop, 'Corflute', 'rigid', 'sheet', 0, 11),
    (p_shop, 'PVC foam board', 'rigid', 'sheet', 0, 12),
    (p_shop, 'Solid aluminium', 'rigid', 'sheet', 0, 13),
    (p_shop, 'Aluminium lengths', 'lengths', 'length', 0, 14),
    (p_shop, 'LED lighting', 'illumination', 'unit', 0, 15),
    (p_shop, 'Fixings and tapes', 'hardware', 'unit', 0, 16)
  on conflict (shop_id, name) do nothing;
$$;

create or replace function public.shops_add_categories()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.add_default_categories(new.id);
  return new;
end $$;
create trigger shops_add_categories after insert on public.shops
  for each row execute function public.shops_add_categories();

select public.add_default_categories(id) from public.shops;

-- ---------------------------------------------------------------- suppliers
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  branch text,
  phone text not null check (length(trim(phone)) >= 6),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  website text,
  address text,
  notes text,
  source public.supplier_source not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id)
);
create index suppliers_shop_idx on public.suppliers(shop_id, name);
create trigger suppliers_updated_at before update on public.suppliers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  category_id uuid not null,
  supplier_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  supplier_code text,
  colour_name text,
  colour_code text,
  roll_width_mm numeric(8,1) check (roll_width_mm > 0),
  roll_length_m numeric(8,2) check (roll_length_m > 0),
  sheet_w_mm numeric(8,1) check (sheet_w_mm > 0),
  sheet_h_mm numeric(8,1) check (sheet_h_mm > 0),
  length_mm numeric(8,1) check (length_mm > 0),
  price_minor int not null default 0 check (price_minor >= 0), -- cents
  price_unit public.price_unit not null,
  indoor_outdoor public.indoor_outdoor,
  life_years numeric(4,1) check (life_years > 0),
  needs_laminate_outdoors boolean not null default false,
  film_type public.film_type,
  install_notes text,
  datasheet_url text,
  price_updated_at timestamptz not null default now(),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id),
  foreign key (category_id, shop_id) references public.material_categories(id, shop_id) on delete restrict,
  foreign key (supplier_id, shop_id) references public.suppliers(id, shop_id) on delete restrict
);
create index products_shop_idx on public.products(shop_id, category_id, name);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- When the price changes, remember when.
create or replace function public.products_price_date()
returns trigger language plpgsql as $$
begin
  if new.price_minor is distinct from old.price_minor then new.price_updated_at := now(); end if;
  return new;
end $$;
create trigger products_price_date before update on public.products
  for each row execute function public.products_price_date();

-- Materials on a proof can now point at a product from the same shop.
alter table public.sign_item_materials
  add constraint sign_item_materials_product_fk foreign key (product_id) references public.products(id) on delete set null;
create or replace function public.same_shop_product()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.product_id is not null and not exists (
    select 1 from public.products p where p.id = new.product_id and p.shop_id = new.shop_id) then
    raise exception 'That product belongs to another shop.';
  end if;
  return new;
end $$;
create trigger sign_item_materials_same_shop before insert or update of product_id on public.sign_item_materials
  for each row execute function public.same_shop_product();
-- new_proof_revision already copies product_id.

-- ---------------------------------------------------------------- orders
create table public.material_orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  supplier_id uuid not null,
  status public.order_status not null default 'draft',
  sent_via public.order_channel,
  sent_at timestamptz,
  received_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id),
  foreign key (supplier_id, shop_id) references public.suppliers(id, shop_id) on delete restrict,
  check (status <> 'sent' or (sent_at is not null and sent_via is not null)),
  check (status <> 'received' or received_at is not null)
);
create index material_orders_shop_idx on public.material_orders(shop_id, status);
-- Only one draft order per supplier: new lines join it.
create unique index material_orders_one_draft on public.material_orders(shop_id, supplier_id) where status = 'draft';
create trigger material_orders_updated_at before update on public.material_orders
  for each row execute function public.set_updated_at();

create table public.material_order_lines (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  order_id uuid not null,
  product_id uuid not null,
  qty numeric(10,3) not null check (qty > 0),
  unit text not null,
  unit_price_minor int not null check (unit_price_minor >= 0),
  line_total_minor int not null check (line_total_minor >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id),
  unique (order_id, product_id, unit),
  foreign key (order_id, shop_id) references public.material_orders(id, shop_id) on delete cascade,
  foreign key (product_id, shop_id) references public.products(id, shop_id) on delete restrict
);
create trigger material_order_lines_updated_at before update on public.material_order_lines
  for each row execute function public.set_updated_at();

-- Lines on a sent or received order can't change.
create or replace function public.guard_order_lines()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_status public.order_status;
begin
  select o.status into v_status from public.material_orders o where o.id = coalesce(new.order_id, old.order_id);
  if v_status is not null and v_status <> 'draft' then
    raise exception 'This order has been sent, so its lines can''t change.';
  end if;
  return coalesce(new, old);
end $$;
create trigger material_order_lines_guard before insert or update or delete on public.material_order_lines
  for each row execute function public.guard_order_lines();

-- ---------------------------------------------------------------- job material list (rack check)
create table public.job_materials (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_id uuid not null,
  proof_id uuid,
  product_id uuid not null,
  qty numeric(10,3) not null check (qty > 0),
  unit text not null,
  note text,
  in_rack boolean not null default false,
  order_line_id uuid references public.material_order_lines(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (job_id, shop_id) references public.jobs(id, shop_id) on delete cascade,
  foreign key (product_id, shop_id) references public.products(id, shop_id) on delete restrict
);
create index job_materials_job_idx on public.job_materials(job_id);
create trigger job_materials_updated_at before update on public.job_materials
  for each row execute function public.set_updated_at();

-- Puts a job's unticked, not-yet-ordered lines onto draft orders: one per supplier,
-- joining an existing draft (so two jobs' needs for the same product become one line).
create or replace function public.add_job_to_draft_orders(p_job uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_shop uuid;
  v_line record;
  v_order uuid;
  v_order_line uuid;
  v_count int := 0;
begin
  select j.shop_id into v_shop from public.jobs j where j.id = p_job;
  if v_shop is null or not public.has_shop_role(v_shop, '{owner,office}') then
    raise exception 'Job not found.';
  end if;
  for v_line in
    select jm.id, jm.product_id, jm.qty, jm.unit, p.supplier_id, p.price_minor
    from public.job_materials jm join public.products p on p.id = jm.product_id
    where jm.job_id = p_job and not jm.in_rack and jm.order_line_id is null
    order by p.supplier_id
  loop
    insert into public.material_orders (shop_id, supplier_id) values (v_shop, v_line.supplier_id)
    on conflict (shop_id, supplier_id) where status = 'draft' do nothing;
    select o.id into v_order from public.material_orders o
    where o.shop_id = v_shop and o.supplier_id = v_line.supplier_id and o.status = 'draft';

    insert into public.material_order_lines (shop_id, order_id, product_id, qty, unit, unit_price_minor, line_total_minor)
    values (v_shop, v_order, v_line.product_id, v_line.qty, v_line.unit, v_line.price_minor, round(v_line.qty * v_line.price_minor))
    on conflict (order_id, product_id, unit) do update
      set qty = public.material_order_lines.qty + excluded.qty,
          line_total_minor = round((public.material_order_lines.qty + excluded.qty) * public.material_order_lines.unit_price_minor)
    returning id into v_order_line;
    update public.job_materials set order_line_id = v_order_line where id = v_line.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- ---------------------------------------------------------------- row level security
alter table public.material_categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.material_orders enable row level security;
alter table public.material_order_lines enable row level security;
alter table public.job_materials enable row level security;

-- Office side reads the catalogue (designers pick products on proofs); owner/office change it.
create policy material_categories_select on public.material_categories for select to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'));
create policy material_categories_update on public.material_categories for update to authenticated
  using (public.has_shop_role(shop_id, '{owner}')) with check (public.has_shop_role(shop_id, '{owner}'));

create policy suppliers_select on public.suppliers for select to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'));
create policy suppliers_write on public.suppliers for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));

create policy products_select on public.products for select to authenticated
  using (public.has_shop_role(shop_id, '{owner,office,designer}'));
create policy products_write on public.products for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));

create policy material_orders_all on public.material_orders for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy material_order_lines_all on public.material_order_lines for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));

create policy job_materials_select on public.job_materials for select to authenticated
  using (public.can_see_job(job_id));
create policy job_materials_write on public.job_materials for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));

-- ---------------------------------------------------------------- grants
grant select, update on public.material_categories to authenticated;
grant select, insert, update, delete on public.suppliers, public.products, public.material_orders,
  public.material_order_lines, public.job_materials to authenticated;
grant all on public.material_categories, public.suppliers, public.products, public.material_orders,
  public.material_order_lines, public.job_materials to service_role;
grant execute on function public.add_job_to_draft_orders(uuid) to authenticated;
revoke execute on function public.add_job_to_draft_orders(uuid) from anon, public;
revoke execute on function public.add_default_categories(uuid) from anon, authenticated, public;
