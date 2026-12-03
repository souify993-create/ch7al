create extension if not exists pgcrypto;

create table public.ch7al_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_fr text not null,
  name_ar text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.ch7al_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.ch7al_categories(id) on delete restrict,
  slug text not null unique,
  name_fr text not null,
  name_ar text not null,
  unit_fr text not null,
  unit_ar text,
  description_fr text,
  description_ar text,
  icon_key text not null default 'circle',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ch7al_price_observations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.ch7al_items(id) on delete restrict,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'MAD' check (currency = 'MAD'),
  city text,
  region text,
  source_label text,
  source_url text,
  observed_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  created_at timestamptz not null default now()
);

create index ch7al_items_category_sort_idx on public.ch7al_items(category_id, sort_order);
create index ch7al_prices_item_status_date_idx on public.ch7al_price_observations(item_id, status, observed_at desc);
create index ch7al_prices_city_idx on public.ch7al_price_observations(city);

alter table public.ch7al_categories enable row level security;
alter table public.ch7al_items enable row level security;
alter table public.ch7al_price_observations enable row level security;

create policy "Public can read active CH7AL categories"
on public.ch7al_categories for select to anon, authenticated
using (is_active = true);

create policy "Public can read active CH7AL items"
on public.ch7al_items for select to anon, authenticated
using (is_active = true);

create policy "Public can read verified CH7AL prices"
on public.ch7al_price_observations for select to anon, authenticated
using (status = 'verified');

grant select on public.ch7al_categories, public.ch7al_items, public.ch7al_price_observations to anon, authenticated;

insert into public.ch7al_categories (slug, name_fr, name_ar, sort_order)
values
  ('produits', 'Produits', 'المنتجات', 1),
  ('services', 'Services', 'الخدمات', 2)
on conflict (slug) do nothing;

insert into public.ch7al_items (category_id, slug, name_fr, name_ar, unit_fr, unit_ar, description_fr, icon_key, sort_order)
select c.id, v.slug, v.name_fr, v.name_ar, v.unit_fr, v.unit_ar, v.description_fr, v.icon_key, v.sort_order
from (values
  ('fuel','GasOil','الغازوال','DH / litre','درهم / لتر','Prix à confirmer selon la station et la ville.','fuel',1,'produits'),
  ('gold','Or 18K','الذهب','DH / gramme','درهم / غرام','Repère indicatif ; le tarif dépend du bijoutier et de la finition.','gem',2,'produits'),
  ('bread','Pain','الخبز','DH / unité','درهم / وحدة','Le prix dépend du poids et du point de vente.','wheat',3,'produits'),
  ('gas','Gaz butane','بوطا','DH / bouteille 12 kg','درهم / قنينة 12 كلغ','Prix de la bouteille domestique de 12 kg.','flame',4,'produits'),
  ('sardines','Sardines','السردين','DH / kg','درهم / كلغ','Le prix dépend du marché et de la fraîcheur.','fish',5,'produits'),
  ('coffee','Café','القهوة','DH / 250 g','درهم / 250 غ','Prix selon la marque et le point de vente.','coffee',6,'produits'),
  ('olive','Huile d’olive','زيت الزيتون','DH / litre','درهم / لتر','Le prix dépend de la variété et de la qualité.','droplets',7,'produits'),
  ('rental','Location voiture','كراء السيارات','DH / jour','درهم / اليوم','Tarif selon l’agence, le véhicule et les conditions.','car-front',8,'services')
) as v(slug,name_fr,name_ar,unit_fr,unit_ar,description_fr,icon_key,sort_order,category_slug)
join public.ch7al_categories c on c.slug = v.category_slug
on conflict (slug) do nothing;
