-- PDF store setup. Run once in the Supabase SQL editor.

-- 1) Purchases. One row per paid Razorpay payment.
create table if not exists public.pdf_purchases (
  id bigint generated always as identity primary key,
  payment_id text not null unique,
  order_id text not null,
  product_slug text not null,
  phone text not null default '',   -- last 10 digits of the phone typed at checkout
  amount integer not null,          -- in paise
  created_at timestamptz not null default now()
);
create index if not exists pdf_purchases_phone_idx on public.pdf_purchases (phone);

-- Price steps (₹99 / ₹149 / ₹199) count only sales made in the same mode, so Razorpay test
-- payments never use up the real steps. Safe to run again.
alter table public.pdf_purchases add column if not exists is_test boolean not null default false;
create index if not exists pdf_purchases_slug_idx on public.pdf_purchases (product_slug, is_test);

-- Only the server (service role key) can read or write. No public policies on purpose.
alter table public.pdf_purchases enable row level security;

-- 2) Private bucket for the PDF files. Not public: files are only served through short signed links.
insert into storage.buckets (id, name, public)
values ('pdfs', 'pdfs', false)
on conflict (id) do update set public = false;
