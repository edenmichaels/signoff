-- Quotes: one per job, with the shop's rates copied in when it's made so later Settings changes don't alter it.
-- Prices are office work: only owner/office can see or change quotes.

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  job_id uuid not null,
  labour_rate_minor integer not null check (labour_rate_minor >= 0 and labour_rate_minor <= 10000000),
  markup_pct numeric(5,2) not null check (markup_pct >= 0 and markup_pct <= 500),
  tax_rate numeric(5,2) not null check (tax_rate >= 0 and tax_rate <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id),
  unique (id, shop_id),
  foreign key (job_id, shop_id) references public.jobs(id, shop_id) on delete cascade
);
create trigger quotes_updated_at before update on public.quotes
  for each row execute function public.set_updated_at();

create table public.quote_lines (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  quote_id uuid not null,
  position integer not null default 0,
  sign_type text not null check (char_length(sign_type) between 1 and 120),
  width_mm numeric(10,2) not null check (width_mm > 0 and width_mm <= 100000),
  height_mm numeric(10,2) not null check (height_mm > 0 and height_mm <= 100000),
  qty integer not null check (qty between 1 and 10000),
  product_id uuid,
  material_name text not null check (char_length(material_name) between 1 and 160),
  vinyl_m2 numeric(10,3) not null default 0 check (vinyl_m2 >= 0 and vinyl_m2 <= 10000),
  labour_hours numeric(7,2) not null default 0 check (labour_hours >= 0 and labour_hours <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (quote_id, shop_id) references public.quotes(id, shop_id) on delete cascade,
  foreign key (product_id, shop_id) references public.products(id, shop_id) on delete set null (product_id)
);
create index quote_lines_quote_idx on public.quote_lines(quote_id, position);
create trigger quote_lines_updated_at before update on public.quote_lines
  for each row execute function public.set_updated_at();

alter table public.quotes enable row level security;
alter table public.quote_lines enable row level security;

create policy quotes_all on public.quotes for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));
create policy quote_lines_all on public.quote_lines for all to authenticated
  using (public.has_shop_role(shop_id, '{owner,office}')) with check (public.has_shop_role(shop_id, '{owner,office}'));

grant select, insert, update, delete on public.quotes, public.quote_lines to authenticated;
grant all on public.quotes, public.quote_lines to service_role;
