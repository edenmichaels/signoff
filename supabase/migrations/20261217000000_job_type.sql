-- Sign or car/vehicle jobs (Eden, 2026-12-13). Additive: every existing job becomes a sign job, nothing else changes.
alter table public.jobs
  add column job_type text not null default 'sign' check (job_type in ('sign', 'vehicle')),
  add column vehicle_make_model text check (char_length(vehicle_make_model) <= 200),
  add column vehicle_colour text check (char_length(vehicle_colour) <= 100),
  add column vehicle_rego text check (char_length(vehicle_rego) <= 20),
  add column wrap_coverage text check (wrap_coverage in ('full', 'half', 'decals'));
