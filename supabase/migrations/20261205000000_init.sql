-- Phase 0 baseline. The business tables (shops, jobs, customers...) arrive in Phase 1.
-- gen_random_bytes() is used later to make customer approval-link tokens.
create extension if not exists pgcrypto with schema extensions;
