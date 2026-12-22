create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null
    check (char_length(btrim(customer_name)) between 1 and 60),
  customer_email text not null
    check (char_length(customer_email) between 3 and 254),
  rating smallint not null
    check (rating between 1 and 5),
  review_text text not null
    check (char_length(btrim(review_text)) between 10 and 2000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index reviews_approved_created_at_idx
  on public.reviews (created_at desc)
  where approved = true;

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
