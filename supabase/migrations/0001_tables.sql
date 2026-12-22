-- Tables for RestaurantOS. Money is whole paise.
-- "unique (restaurant_id, id)" lets other tables link to a row ONLY within the same restaurant.

create type public.member_role as enum ('owner', 'manager', 'kitchen', 'waiter');
create type public.order_status as enum ('new', 'preparing', 'ready', 'served', 'cancelled');
create type public.order_source as enum ('customer', 'staff');
create type public.food_type as enum ('veg', 'non_veg', 'egg');

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 100),
  logo_path text,
  cover_path text,
  address text,
  phone text,
  opening_hours jsonb not null default '{}',
  theme jsonb not null default '{}',
  accepting_orders boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default ''
);

create table public.restaurant_members (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);
create index on public.restaurant_members (user_id);

create table public.platform_admins (
  user_id uuid primary key references public.profiles (id) on delete cascade
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  sort_order int not null default 0,
  is_active boolean not null default true,
  unique (restaurant_id, id),
  unique (restaurant_id, name)
);

-- Prices live only in item_variants. A simple item has one variant with an empty name.
create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid not null,
  name text not null check (length(name) between 1 and 100),
  description text not null default '',
  food_type public.food_type not null default 'veg',
  image_path text,
  is_available boolean not null default true,
  archived_at timestamptz,
  unique (restaurant_id, id),
  foreign key (restaurant_id, category_id) references public.categories (restaurant_id, id)
);
create index on public.menu_items (restaurant_id, category_id);

create table public.item_variants (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  menu_item_id uuid not null,
  name text not null default '',
  price_paise int not null check (price_paise >= 0),
  sort_order int not null default 0,
  archived_at timestamptz,
  unique (restaurant_id, menu_item_id, id),
  foreign key (restaurant_id, menu_item_id) references public.menu_items (restaurant_id, id)
);

create table public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  label text not null check (length(label) between 1 and 20),
  qr_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  is_active boolean not null default true,
  unique (restaurant_id, id),
  unique (restaurant_id, label)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null,
  business_date date not null default ((now() at time zone 'Asia/Kolkata')::date),
  order_number int not null,
  status public.order_status not null default 'new',
  source public.order_source not null default 'customer',
  total_paise int not null check (total_paise >= 0),
  note text not null default '' check (length(note) <= 200),
  public_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, id),
  unique (restaurant_id, business_date, order_number),
  unique (restaurant_id, idempotency_key),
  foreign key (restaurant_id, table_id) references public.dining_tables (restaurant_id, id)
);
create index on public.orders (restaurant_id, status, created_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  order_id uuid not null,
  menu_item_id uuid not null,
  variant_id uuid not null,
  item_name text not null,          -- copied at order time
  variant_name text not null default '',
  unit_price_paise int not null check (unit_price_paise >= 0),
  quantity int not null check (quantity between 1 and 20),
  instructions text not null default '' check (length(instructions) <= 200),
  foreign key (restaurant_id, order_id) references public.orders (restaurant_id, id) on delete cascade,
  foreign key (restaurant_id, menu_item_id, variant_id)
    references public.item_variants (restaurant_id, menu_item_id, id)
);
create index on public.order_items (order_id);

create table public.order_status_events (
  id bigint generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  order_id uuid not null,
  from_status public.order_status not null,
  to_status public.order_status not null,
  changed_by uuid,
  changed_at timestamptz not null default now(),
  foreign key (restaurant_id, order_id) references public.orders (restaurant_id, id) on delete cascade
);

create table public.order_counters (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  business_date date not null,
  last_number int not null default 0,
  primary key (restaurant_id, business_date)
);
