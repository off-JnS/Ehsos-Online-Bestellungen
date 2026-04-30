-- ================================================================
-- Ehso's Burger – Supabase Datenbankschema
-- Dieses SQL in der Supabase SQL-Editor ausführen
-- ================================================================

-- Erweiterungen aktivieren
create extension if not exists "uuid-ossp";

-- ================================================================
-- TABELLEN
-- ================================================================

-- Benutzerprofile (wird automatisch bei Supabase Auth-Registrierung befüllt)
create table public.profiles (
  id          uuid references auth.users on delete cascade not null primary key,
  email       text not null,
  name        text not null,
  phone       text,
  role        text not null default 'customer' check (role in ('customer', 'restaurant')),
  created_at  timestamptz not null default now()
);

-- Lieferadressen
create table public.addresses (
  id            uuid default uuid_generate_v4() primary key,
  user_id       uuid references public.profiles(id) on delete cascade not null,
  label         text,
  street        text not null,
  house_number  text not null,
  city          text not null,
  zip           text not null,
  is_default    boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Menü-Kategorien
create table public.menu_categories (
  id          uuid default uuid_generate_v4() primary key,
  name        text not null,
  sort_order  integer not null default 0
);

-- Menü-Artikel
create table public.menu_items (
  id            uuid default uuid_generate_v4() primary key,
  category_id   uuid references public.menu_categories(id) on delete cascade not null,
  name          text not null,
  description   text,
  price         numeric(10,2) not null,
  image_url     text,
  allergens     text[] default '{}',
  is_available  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

-- Bestellungen
create table public.orders (
  id                        uuid default uuid_generate_v4() primary key,
  user_id                   uuid references public.profiles(id) on delete set null,
  address_id                uuid references public.addresses(id) on delete set null,
  type                      text not null check (type in ('delivery', 'pickup')),
  status                    text not null default 'pending' check (status in (
    'pending', 'confirmed', 'preparing', 'ready',
    'out_for_delivery', 'ready_for_pickup',
    'delivered', 'picked_up', 'cancelled'
  )),
  payment_method            text not null check (payment_method in ('card', 'paypal', 'cash')),
  payment_status            text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  stripe_payment_intent_id  text,
  paypal_order_id           text,
  subtotal                  numeric(10,2) not null,
  delivery_fee              numeric(10,2) not null default 0,
  total                     numeric(10,2) not null,
  notes                     text,
  estimated_time            integer, -- Minuten
  created_at                timestamptz not null default now()
);

-- Bestellpositionen
create table public.order_items (
  id              uuid default uuid_generate_v4() primary key,
  order_id        uuid references public.orders(id) on delete cascade not null,
  menu_item_id    uuid references public.menu_items(id) on delete set null,
  name_at_order   text not null,
  quantity        integer not null check (quantity > 0),
  price_at_order  numeric(10,2) not null
);

-- Bestellstatus-Verlauf
create table public.order_status_history (
  id          uuid default uuid_generate_v4() primary key,
  order_id    uuid references public.orders(id) on delete cascade not null,
  status      text not null,
  note        text,
  changed_at  timestamptz not null default now()
);

-- ================================================================
-- ROW LEVEL SECURITY (RLS)
-- ================================================================

alter table public.profiles           enable row level security;
alter table public.addresses          enable row level security;
alter table public.menu_categories    enable row level security;
alter table public.menu_items         enable row level security;
alter table public.orders             enable row level security;
alter table public.order_items        enable row level security;
alter table public.order_status_history enable row level security;

-- Profiles
create policy "Benutzer sehen eigenes Profil"
  on public.profiles for select using (auth.uid() = id);
create policy "Benutzer aktualisieren eigenes Profil"
  on public.profiles for update using (auth.uid() = id);
create policy "Restaurant sieht alle Profile"
  on public.profiles for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );

-- Adressen
create policy "Benutzer verwalten eigene Adressen"
  on public.addresses for all using (auth.uid() = user_id);

-- Menü (öffentlich lesbar)
create policy "Jeder kann Kategorien lesen"
  on public.menu_categories for select using (true);
create policy "Jeder kann Menü lesen"
  on public.menu_items for select using (true);
create policy "Restaurant verwaltet Kategorien"
  on public.menu_categories for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );
create policy "Restaurant verwaltet Menü"
  on public.menu_items for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );

-- Bestellungen
create policy "Benutzer sehen eigene Bestellungen"
  on public.orders for select using (auth.uid() = user_id);
create policy "Benutzer erstellen Bestellungen"
  on public.orders for insert with check (auth.uid() = user_id);
create policy "Restaurant sieht alle Bestellungen"
  on public.orders for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );
create policy "Restaurant aktualisiert Bestellstatus"
  on public.orders for update using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );

-- Bestellpositionen
create policy "Benutzer sehen eigene Bestellpositionen"
  on public.order_items for select using (
    exists (select 1 from public.orders where id = order_id and user_id = auth.uid())
  );
create policy "Benutzer erstellen Bestellpositionen"
  on public.order_items for insert with check (
    exists (select 1 from public.orders where id = order_id and user_id = auth.uid())
  );
create policy "Restaurant sieht alle Bestellpositionen"
  on public.order_items for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );

-- Statusverlauf
create policy "Benutzer sehen eigenen Statusverlauf"
  on public.order_status_history for select using (
    exists (select 1 from public.orders where id = order_id and user_id = auth.uid())
  );
create policy "Restaurant verwaltet Statusverlauf"
  on public.order_status_history for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'restaurant')
  );

-- ================================================================
-- TRIGGER: Profil automatisch bei Registrierung erstellen
-- ================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'customer')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ================================================================
-- TRIGGER: Status-History bei Statusänderung automatisch befüllen
-- ================================================================

create or replace function public.handle_order_status_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if old.status is distinct from new.status then
    insert into public.order_status_history (order_id, status)
    values (new.id, new.status);
  end if;
  return new;
end;
$$;

create trigger on_order_status_changed
  after update on public.orders
  for each row execute procedure public.handle_order_status_change();

-- ================================================================
-- BEISPIELDATEN: Menü
-- ================================================================

insert into public.menu_categories (name, sort_order) values
  ('Burger', 1),
  ('Chicken', 2),
  ('Beilagen', 3),
  ('Getränke', 4),
  ('Desserts', 5);

insert into public.menu_items (category_id, name, description, price, is_available, sort_order)
select c.id, m.name, m.description, m.price, true, m.sort_order
from (values
  ('Burger', 'Ehso''s Classic Burger', 'Rindfleisch-Patty, Cheddar, Salat, Tomate, Zwiebeln, Soße', 9.99, 1),
  ('Burger', 'Doppel Smash Burger', 'Zwei Smash-Patties, doppelt Käse, karamellisierte Zwiebeln', 13.99, 2),
  ('Burger', 'BBQ Bacon Burger', 'Rindfleisch, Bacon, BBQ-Soße, Cheddar, Zwiebeln', 12.49, 3),
  ('Burger', 'Mushroom Swiss Burger', 'Rindfleisch, Champignons, Schweizer Käse, Knoblauch-Mayo', 12.49, 4),
  ('Burger', 'Veggie Burger', 'Veganer Patty, Avocado, Rucola, Tomaten', 10.99, 5),
  ('Chicken', 'Crispy Chicken Burger', 'Knuspriges Hähnchen, Coleslaw, Jalapeños, Honig-Senf', 11.49, 1),
  ('Chicken', 'Chicken Wrap', 'Gegrilltes Hähnchen, Caesar-Dressing, Parmesan', 9.99, 2),
  ('Beilagen', 'Pommes Frites', 'Knusprige Hausgemachte Pommes, Meersalz', 3.99, 1),
  ('Beilagen', 'Süßkartoffel Pommes', 'Süßkartoffel-Pommes mit Chipotle-Dip', 4.49, 2),
  ('Beilagen', 'Onion Rings', 'Hausgemachte Zwiebelringe, Dip', 3.99, 3),
  ('Beilagen', 'Coleslaw', 'Hausgemachter Krautsalat, cremig', 2.49, 4),
  ('Getränke', 'Cola', '0,4L', 2.99, 1),
  ('Getränke', 'Cola Zero', '0,4L', 2.99, 2),
  ('Getränke', 'Sprite', '0,4L', 2.99, 3),
  ('Getränke', 'Wasser', '0,5L still oder sprudelnd', 1.99, 4),
  ('Getränke', 'Milkshake', 'Vanilla, Schokolade oder Erdbeere, 0,4L', 4.99, 5),
  ('Desserts', 'Churros', '5 Stück mit Schokoladendip', 4.49, 1),
  ('Desserts', 'Brownie', 'Warmer Schokoladen-Brownie mit Vanilleeis', 5.49, 2)
) as m(category_name, name, description, price, sort_order)
join public.menu_categories c on c.name = m.category_name;

-- ================================================================
-- SUPABASE REALTIME für Orders aktivieren
-- ================================================================
-- In Supabase Dashboard: Database → Replication → public.orders auf "true" setzen
-- Oder via SQL:
-- alter publication supabase_realtime add table public.orders;
-- alter publication supabase_realtime add table public.order_status_history;
