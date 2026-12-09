-- Starred suppliers show first; osm_id remembers which map listing a supplier came from.
alter table public.suppliers
  add column favourite boolean not null default false,
  add column osm_id text check (osm_id is null or osm_id ~ '^(node|way|relation)/[0-9]+$');
create unique index suppliers_osm_unique on public.suppliers(shop_id, osm_id) where osm_id is not null;
