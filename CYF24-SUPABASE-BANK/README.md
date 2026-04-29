# CYF 24 Supabase Bank — Full Rewrite

This is a full React + Supabase rebuild. It is not a static mockup.

## What works

- Client registration
- Client password creation
- Country dropdown
- Employment type dropdown
- GB/GBP and EUR account creation
- Passport/ID upload
- Selfie upload
- Supabase Auth login
- Client dashboard with accounts, transactions, notifications
- Admin dashboard
- Admin can view clients, verify/edit KYC status, view KYC documents, edit client profile, change balances, add/delete transactions, send notifications

## Setup

1. Create a Supabase project.
2. Go to Supabase SQL Editor.
3. Run `supabase/schema.sql`.
4. In Supabase Auth settings, for first setup, disable email confirmation or confirm users manually.
5. Create `.env.local` from `.env.example`.
6. Run:

```bash
npm install
npm run dev
```

## Create admin

Register an admin user through the app, then run:

```sql
update public.profiles
set role = 'admin', kyc_status = 'approved'
where email = 'admin@cyf24.com';
```

## Deploy to Vercel

Add these Environment Variables in Vercel:

```env
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Then deploy normally.

## Important

This is a technical starter. A real bank requires regulated financial authorisation, legal review, secure KYC provider, proper backend controls, encryption, audit, monitoring, data protection and compliance.
