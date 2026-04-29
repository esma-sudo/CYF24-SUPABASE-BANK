create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'client' check (role in ('client', 'admin')),
  first_name text,
  last_name text,
  email text unique not null,
  phone text,
  dob text,
  nationality text,
  country text,
  address text,
  postcode text,
  employment_type text,
  occupation text,
  source_funds text,
  tax_residency text,
  id_number text,
  kyc_status text not null default 'pending' check (kyc_status in ('pending','approved','rejected','documents_required')),
  risk_level text not null default 'low' check (risk_level in ('low','medium','high')),
  created_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  currency text not null check (currency in ('GBP','EUR')),
  label text not null,
  iban text,
  sort_code text,
  account_number text,
  balance numeric(14,2) not null default 0,
  status text not null default 'active' check (status in ('active','frozen','closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  description text not null,
  amount numeric(14,2) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.kyc_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  doc_type text not null check (doc_type in ('passport_front','passport_back','selfie')),
  file_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  details text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table public.kyc_documents enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles for update using (id = auth.uid() or public.is_admin());

drop policy if exists "accounts_select_own_or_admin" on public.accounts;
create policy "accounts_select_own_or_admin" on public.accounts for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "accounts_insert_own_or_admin" on public.accounts;
create policy "accounts_insert_own_or_admin" on public.accounts for insert with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "accounts_update_admin" on public.accounts;
create policy "accounts_update_admin" on public.accounts for update using (public.is_admin());

drop policy if exists "transactions_select_own_or_admin" on public.transactions;
create policy "transactions_select_own_or_admin" on public.transactions for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "transactions_insert_admin" on public.transactions;
create policy "transactions_insert_admin" on public.transactions for insert with check (public.is_admin());
drop policy if exists "transactions_update_admin" on public.transactions;
create policy "transactions_update_admin" on public.transactions for update using (public.is_admin());
drop policy if exists "transactions_delete_admin" on public.transactions;
create policy "transactions_delete_admin" on public.transactions for delete using (public.is_admin());

drop policy if exists "kyc_select_own_or_admin" on public.kyc_documents;
create policy "kyc_select_own_or_admin" on public.kyc_documents for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "kyc_insert_own" on public.kyc_documents;
create policy "kyc_insert_own" on public.kyc_documents for insert with check (user_id = auth.uid());

drop policy if exists "notifications_select_own_or_admin" on public.notifications;
create policy "notifications_select_own_or_admin" on public.notifications for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "notifications_insert_admin" on public.notifications;
create policy "notifications_insert_admin" on public.notifications for insert with check (public.is_admin());

drop policy if exists "audit_select_admin" on public.audit_log;
create policy "audit_select_admin" on public.audit_log for select using (public.is_admin());
drop policy if exists "audit_insert_authenticated" on public.audit_log;
create policy "audit_insert_authenticated" on public.audit_log for insert with check (auth.uid() is not null);

insert into storage.buckets (id, name, public)
values ('kyc-documents', 'kyc-documents', false)
on conflict (id) do nothing;

drop policy if exists "kyc_storage_own_upload" on storage.objects;
create policy "kyc_storage_own_upload" on storage.objects
for insert to authenticated
with check (bucket_id = 'kyc-documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "kyc_storage_own_or_admin_read" on storage.objects;
create policy "kyc_storage_own_or_admin_read" on storage.objects
for select to authenticated
using (bucket_id = 'kyc-documents' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- To make an admin after signup:
-- update public.profiles set role = 'admin', kyc_status = 'approved' where email = 'admin@cyf24.com';
