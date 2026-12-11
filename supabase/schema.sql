-- PickMacApps Upgraded Stack: Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor to initialize all tables and RLS policies.
--
-- NOTE: later migrations add more-than-this-file columns/tables (featured orders,
-- paid backlinks, admin management, submissions/profiles, and the claim system:
-- apps.user_id + app_claims in supabase/claim-system.sql). Those migration files
-- are the source of truth for their additions; this file stays the base schema.

create extension if not exists "pgcrypto";

create table if not exists public.categories (
  slug text primary key,
  name text not null,
  emoji text not null default '✨',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text not null,
  description text not null default '',
  icon text not null,
  demo text not null default '',
  website text not null,
  category text not null references public.categories(slug) on update cascade,
  category_name text not null,
  pricing text not null check (pricing in ('free', 'freemium', 'paid')) default 'free',
  price_label text,
  status text not null check (status in ('draft', 'published', 'archived')) default 'published',
  editor_choice boolean not null default false,
  featured_tier text check (featured_tier in ('article', 'featured')),
  featured_at timestamptz,
  featured_until timestamptz,
  is_verified boolean not null default false,
  has_paid_backlink boolean not null default false,
  is_open_source boolean not null default false,
  github_url text,
  github_stars integer,
  is_offline boolean not null default false,
  apple_silicon boolean not null default true,
  developer_name text,
  macos_version text,
  gallery_images text[] not null default '{}',
  secondary_categories text[] not null default '{}',
  alternatives text[] not null default '{}',
  listed_date text,
  deal_badge text,
  deal_url text,
  views_7d integer not null default 0,
  click_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_apps_status_created on public.apps (status, created_at desc);
create index if not exists idx_apps_category on public.apps (category);
create index if not exists idx_apps_featured on public.apps (editor_choice, featured_tier, featured_at);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text not null,
  cover_image text,
  category_label text not null default 'Guides',
  category_color text not null default '#007aff',
  read_minutes integer not null default 4,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  source text not null default 'footer',
  created_at timestamptz not null default now()
);

create table if not exists public.deal_campaigns (
  slug text primary key,
  title text not null,
  window_label text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.categories enable row level security;
alter table public.apps enable row level security;
alter table public.posts enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Public read policies
create policy "Public can read categories" on public.categories for select using (true);
create policy "Public can read published apps"
  on public.apps
  for select
  to anon, authenticated
  using (status = 'published');
create policy "Public can read posts" on public.posts for select using (true);

grant select on public.apps to anon, authenticated;

-- Public insert policy for newsletter
create policy "Anyone can subscribe to newsletter" on public.newsletter_subscribers for insert with check (true);
