-- Company colours (Settings → Company colours). Two new empty columns on shops; existing data isn't touched.
-- Empty means SignOff's own orange and yellow. Only #rrggbb hex values are allowed, so they're safe to put in CSS.
alter table public.shops
  add column brand_color text check (brand_color ~ '^#[0-9a-f]{6}$'),
  add column highlight_color text check (highlight_color ~ '^#[0-9a-f]{6}$');

-- Same access as the rest of the shops table (select and update for signed-in members, RLS decides which rows).
grant select, update on public.shops to authenticated;
grant all on public.shops to service_role;
