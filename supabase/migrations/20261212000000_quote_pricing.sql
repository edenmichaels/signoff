-- Quote pricing settings: labour rate per hour (cents) and default markup % on materials.
alter table public.shops add column labour_rate_minor integer not null default 0 check (labour_rate_minor >= 0 and labour_rate_minor <= 10000000);
alter table public.shops add column markup_pct numeric(5,2) not null default 0 check (markup_pct >= 0 and markup_pct <= 500);
