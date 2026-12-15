-- ============================================================================
-- GREEN FARMES - SCHEMA DO BANCO DE DADOS (SUPABASE / POSTGRES)
-- Cole este SQL completo no SQL Editor do seu projeto Supabase e clique em RUN
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Tabela de Administradores autorizados
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Tabela de Produtos da Farmácia
create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null check (category in ('medicamentos', 'dermocosmeticos', 'cuidados', 'mamae-bebe', 'vitaminas', 'ofertas')),
  brand text not null default '',
  description text default '',
  price numeric(10, 2) not null check (price >= 0),
  original_price numeric(10, 2),
  discount_percentage integer,
  dosage text default '',
  rating numeric(2, 1) not null default 4.9,
  reviews_count integer not null default 0,
  image text not null,
  is_generic boolean not null default false,
  requires_prescription boolean not null default false,
  stock_count integer not null default 50,
  tag text,
  exclusive_brand boolean not null default false,
  options_count integer,
  social_proof text,
  vertical_badge text,
  tiered_pricing text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_created_at on public.products (created_at desc);

-- Trigger para atualizar updated_at automaticamente
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row
  execute function public.set_updated_at();

-- 3. RLS e Permissões da Data API
alter table public.products enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.admin_users to authenticated;

drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "products_insert_admin" on public.products;
create policy "products_insert_admin"
  on public.products
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "products_update_admin" on public.products;
create policy "products_update_admin"
  on public.products
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "products_delete_admin" on public.products;
create policy "products_delete_admin"
  on public.products
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

-- 4. Vincular automaticamente o e-mail admin@greenfarmes.com.br quando criado no Auth
create or replace function public.handle_new_admin_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(new.email) = 'admin@greenfarmes.com.br' then
    insert into public.admin_users (user_id, email)
    values (new.id, lower(new.email))
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.handle_new_admin_user() from public;

drop trigger if exists on_auth_user_created_admin on auth.users;
create trigger on_auth_user_created_admin
  after insert on auth.users
  for each row
  execute function public.handle_new_admin_user();

-- Caso o usuário admin@greenfarmes.com.br já exista em auth.users, promove imediatamente:
insert into public.admin_users (user_id, email)
select id, lower(email)
from auth.users
where lower(email) = 'admin@greenfarmes.com.br'
on conflict (user_id) do nothing;

-- 5. Seed dos 18 produtos iniciais da Green Farmes
insert into public.products (
  id, name, category, brand, description, price, original_price, discount_percentage,
  dosage, rating, reviews_count, image, is_generic, requires_prescription,
  stock_count, tag, exclusive_brand, options_count, social_proof, vertical_badge, tiered_pricing
) values
  ('1', 'Dipirona Monoidratada 500mg/ml Gotas 20ml', 'medicamentos', 'Medley Genérico', 'Analgésico e antitérmico em gotas para alívio rápido de dores e febre.', 6.89, 12.50, 45, 'Gotas 20ml', 4.9, 342, '/products/dipirona.webp', true, false, 85, 'Mais Vendido ES', false, 3, '142 compraram hoje', null, 'a partir de 3 un.'),
  ('2', 'Dorflex Analgésico e Relaxante Muscular 36 Comprimidos', 'medicamentos', 'Sanofi', 'Indicado para alívio da dor associada a contraturas musculares e dor de cabeça tensional.', 21.50, 28.90, 25, 'Cartela 36 Comprimidos', 4.9, 430, '/products/dorflex.webp', false, false, 110, 'Alívio Rápido', false, 2, '89 compraram hoje', null, null),
  ('3', 'Vitamina C + Zinco Efervescente 1000mg 30 Comprimidos', 'vitaminas', 'Redoxon', 'Suplemento com Vitamina C e Zinco para auxílio no funcionamento do sistema imune.', 34.90, 48.00, 27, 'Tubo 30 CPR', 4.8, 198, '/products/redoxon.webp', false, false, 42, 'Imunidade', false, null, '32 querem', null, null),
  ('4', 'Enxaguante Bucal Listerine Cool Mint Leve 500ml Pague 350ml', 'cuidados', 'Johnson & Johnson', 'Elimina até 99,9% dos germes que causam placa, gengivite e mau hálito.', 23.90, 31.90, 25, 'Frasco 500ml', 4.8, 275, '/products/listerine.webp', false, false, 65, 'Higiene Bucal', true, null, '54 querem', 'HIGIENE', null),
  ('5', 'Hidratante Corporal CeraVe Loção 473ml', 'dermocosmeticos', 'CeraVe', 'Loção hidratante com 3 ceramidas essenciais e ácido hialurônico para pele seca a extrasseca.', 94.90, 129.90, 27, 'Frasco Pump 473ml', 5.0, 789, '/products/cerave.webp', false, false, 19, 'Dermatológico', false, null, '28 querem', 'DERMO', null),
  ('6', 'Protetor Solar Facial Anthelios Airlicium FPS 80 40g', 'dermocosmeticos', 'La Roche-Posay', 'Alta proteção solar facial com controle inteligente de oleosidade e toque seco.', 89.90, 114.90, 22, 'Gel Creme 40g', 5.0, 512, '/products/anthelios.webp', false, false, 28, 'Verão Capixaba', false, null, '45 querem', 'SOLAR', null),
  ('7', 'Fralda Pampers Confort Sec Tamanho G 70 Unidades', 'mamae-bebe', 'Pampers', 'Canais extras absorventes que mantêm o bebê sequinho por até 12 horas.', 79.99, 105.00, 24, 'Pacote Econômico', 4.9, 620, '/products/pampers.webp', false, false, 35, 'Leve Mais Por Menos', false, 4, '96 querem', null, 'a partir de 2 pacotes'),
  ('8', 'Amoxicilina + Clavulanato 875mg + 125mg 14 Comprimidos', 'medicamentos', 'EMS Genérico', 'Antibiótico de amplo espectro. Venda sob prescrição médica com retenção de receita.', 38.50, 62.00, 38, '14 Comprimidos Revestidos', 4.7, 156, '/products/amoxicilina.webp', true, true, 50, 'Exige Receita', false, null, null, null, null),
  ('9', 'Neosaldina Analgésico para Dores de Cabeça 30 Drágeas', 'medicamentos', 'Cosmed', 'Ação analgésica e antiespasmódica para alívio rápido de enxaquecas e dores de cabeça.', 29.90, 38.00, 21, 'Caixa com 30 Drágeas', 4.9, 450, '/products/neosaldina.webp', false, false, 90, 'Dores de Cabeça', false, 3, '67 compraram hoje', null, null),
  ('10', 'Gel de Limpeza Facial Effaclar Concentrado 300g', 'dermocosmeticos', 'La Roche-Posay', 'Limpeza profunda desobstruidora de poros para peles oleosas e acneicas.', 78.50, 99.90, 21, 'Refil Econômico 300g', 5.0, 480, '/products/effaclar.webp', false, false, 31, 'Anti-oleosidade', false, null, '19 querem', 'LIMPEZA', null),
  ('11', 'Ômega 3 Puro EPA 540mg DHA 360mg 120 Cápsulas', 'vitaminas', 'Essential Nutrition', 'Óleo de peixe ultrapurificado de alta concentração para saúde cardiovascular e cerebral.', 119.00, 149.00, 20, '120 Cápsulas Softgel', 4.9, 310, '/products/omega3.webp', false, false, 22, 'Coração Saudável', false, null, '14 querem', null, null),
  ('12', 'Fórmula Infantil Nan Supreme Pro 1 800g', 'mamae-bebe', 'Nestlé', 'Fórmula infantil de partida com proteínas parcialmente hidrolisadas, DHA e ARA.', 84.90, 104.90, 19, 'Lata 800g', 4.9, 215, '/products/nan.webp', false, false, 40, 'Nutrição Infantil', false, 2, '25 querem', null, null),
  ('13', 'Protetor Labial FPS15 Nivea Med Repair 4,8g', 'cuidados', 'Nivea', 'Hidratação intensa e reparação imediata para lábios ressecados com FPS 15.', 19.99, 32.49, 38, 'Bastão 4,8g', 4.9, 172, '/products/nivea_labial.jpg', false, false, 45, 'Oferta do Dia', false, null, null, 'LABIAL', null),
  ('14', 'Sérum Facial Anti-idade Revitalift Ácido Hialurônico 30ml', 'dermocosmeticos', 'L''Oréal Paris', 'Sérum preenchedor com 1,5% de Ácido Hialurônico puro que reduz linhas de expressão.', 89.90, 119.90, 25, 'Frasco Conta-gotas 30ml', 5.0, 312, '/products/serum_facial.jpg', false, false, 24, 'Anti-idade', false, null, null, 'SÉRUM', null),
  ('15', 'Protetor Solar Facial Fluido Mineral FPS 50 50ml', 'dermocosmeticos', 'Vichy', 'Proteção mineral fluida de toque ultrasseco resistente à água e ao suor.', 74.90, 99.90, 25, 'Fluido Toque Seco 50ml', 4.9, 245, '/products/protetor_solar.jpg', false, false, 30, 'Toque Seco', false, null, null, 'SOLAR', null),
  ('16', 'Creme Hidratante Reparador Intensivo Pele Seca 200g', 'dermocosmeticos', 'CeraVe', 'Creme rico de textura aveludada que restaura a barreira protetora da pele.', 54.90, 72.00, 23, 'Pote 200g', 5.0, 418, '/products/creme_hidratante.jpg', false, false, 38, 'Ceramidas', false, null, null, 'HIDRATAÇÃO', null),
  ('17', 'Shampoo Anticaspa e Fortalecimento Capilar 200ml', 'cuidados', 'Darrow Doctar', 'Ação anticaspa intensiva desde a primeira aplicação sem ressecar os fios.', 46.90, 59.90, 21, 'Frasco 200ml', 4.8, 189, '/products/shampoo_dermo.jpg', false, false, 40, 'Dermatológico', false, null, null, 'CABELOS', null),
  ('18', 'Gel de Limpeza Facial Purificante Pele Oleosa 150g', 'dermocosmeticos', 'La Roche-Posay', 'Purifica suavemente a pele oleosa reduzindo o brilho excessivo ao longo do dia.', 49.90, 65.00, 23, 'Tubo 150g', 4.9, 260, '/products/effaclar.webp', false, false, 35, 'Anti-oleosidade', false, null, null, 'LIMPEZA', null)
on conflict (id) do nothing;

-- 6. Função RPC segura para baixa automática de estoque ao finalizar pedido no WhatsApp
create or replace function public.decrement_products_stock(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_id text;
  v_qty integer;
  v_current integer;
  v_name text;
  v_insufficient jsonb := '[]'::jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    return jsonb_build_object('ok', false, 'error', 'Lista de itens inválida');
  end if;

  -- 1a passagem: trava linhas e valida estoque de todos os itens
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_id := v_item->>'id';
    v_qty := greatest(0, coalesce((v_item->>'quantity')::integer, 0));
    if v_id is null or v_qty <= 0 then
      continue;
    end if;

    select stock_count, name
      into v_current, v_name
      from public.products
      where id = v_id
      for update;

    if not found then
      continue;
    end if;

    if v_current < v_qty then
      v_insufficient := v_insufficient || jsonb_build_object(
        'id', v_id,
        'name', v_name,
        'available', v_current,
        'requested', v_qty
      );
    end if;
  end loop;

  if jsonb_array_length(v_insufficient) > 0 then
    return jsonb_build_object('ok', false, 'insufficient', v_insufficient);
  end if;

  -- 2a passagem: desconta a quantidade comprada do estoque
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_id := v_item->>'id';
    v_qty := greatest(0, coalesce((v_item->>'quantity')::integer, 0));
    if v_id is null or v_qty <= 0 then
      continue;
    end if;

    update public.products
       set stock_count = greatest(0, stock_count - v_qty),
           updated_at = now()
     where id = v_id;
  end loop;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.decrement_products_stock(jsonb) from public;
grant execute on function public.decrement_products_stock(jsonb) to anon, authenticated;

-- 7. Tabela de Clientes com Proteção LGPD (Lei nº 13.709/2018) e RLS estrito
create table if not exists public.customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  lgpd_consent boolean not null default false,
  lgpd_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customers enable row level security;

grant select, insert, update, delete on public.customers to authenticated;

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
  before update on public.customers
  for each row
  execute function public.set_updated_at();

-- Cada cliente acessa, atualiza ou exclui EXCLUSIVAMENTE seus próprios dados (LGPD)
drop policy if exists "customers_select_own" on public.customers;
create policy "customers_select_own"
  on public.customers
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "customers_insert_own" on public.customers;
create policy "customers_insert_own"
  on public.customers
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id and lgpd_consent = true);

drop policy if exists "customers_update_own" on public.customers;
create policy "customers_update_own"
  on public.customers
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "customers_delete_own" on public.customers;
create policy "customers_delete_own"
  on public.customers
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 8. Tabela de Sessões Visuais (Banners, Cuidados, Serviços, Ecossistema, Stories)
create table if not exists public.site_sections (
  section_key text primary key,
  items jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_sections enable row level security;

grant select on public.site_sections to anon, authenticated;
grant insert, update, delete on public.site_sections to authenticated;

drop trigger if exists trg_site_sections_updated_at on public.site_sections;
create trigger trg_site_sections_updated_at
  before update on public.site_sections
  for each row
  execute function public.set_updated_at();

drop policy if exists "site_sections_select_public" on public.site_sections;
create policy "site_sections_select_public"
  on public.site_sections
  for select
  to anon, authenticated
  using (true);

drop policy if exists "site_sections_insert_admin" on public.site_sections;
create policy "site_sections_insert_admin"
  on public.site_sections
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "site_sections_update_admin" on public.site_sections;
create policy "site_sections_update_admin"
  on public.site_sections
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "site_sections_delete_admin" on public.site_sections;
create policy "site_sections_delete_admin"
  on public.site_sections
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

-- 9. Bucket público no Supabase Storage para upload de imagens pelo Admin
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do nothing;

drop policy if exists "site_media_public_read" on storage.objects;
create policy "site_media_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'site-media');

drop policy if exists "site_media_admin_insert" on storage.objects;
create policy "site_media_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'site-media'
    and exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "site_media_admin_update" on storage.objects;
create policy "site_media_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'site-media'
    and exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'site-media'
    and exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

drop policy if exists "site_media_admin_delete" on storage.objects;
create policy "site_media_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'site-media'
    and exists (
      select 1 from public.admin_users
      where user_id = (select auth.uid())
    )
  );

-- 10. Tabela de Últimas Compras do Cliente (mantém automaticamente apenas as 2 últimas)
create table if not exists public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null,
  total numeric(10, 2) not null check (total >= 0),
  city text not null default 'Vitória',
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_orders_user_created
  on public.customer_orders (user_id, created_at desc);

alter table public.customer_orders enable row level security;

grant select, insert, delete on public.customer_orders to authenticated;

drop policy if exists "customer_orders_select_own" on public.customer_orders;
create policy "customer_orders_select_own"
  on public.customer_orders
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "customer_orders_insert_own" on public.customer_orders;
create policy "customer_orders_insert_own"
  on public.customer_orders
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "customer_orders_delete_own" on public.customer_orders;
create policy "customer_orders_delete_own"
  on public.customer_orders
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Trigger que mantém estritamente apenas as 2 compras mais recentes por cliente
create or replace function public.keep_last_two_orders()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.customer_orders
  where user_id = new.user_id
    and id not in (
      select id
      from public.customer_orders
      where user_id = new.user_id
      order by created_at desc
      limit 2
    );
  return new;
end;
$$;

drop trigger if exists trg_keep_last_two_orders on public.customer_orders;
create trigger trg_keep_last_two_orders
  after insert on public.customer_orders
  for each row
  execute function public.keep_last_two_orders();
