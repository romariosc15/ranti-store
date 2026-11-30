-- Datos de demostración de Ranti Store (productos ficticios, precios en céntimos de PEN)

insert into public.categories (slug, name, description, sort_order) values
  ('laptops', 'Laptops', 'Laptops para estudio, trabajo y gaming.', 1),
  ('celulares', 'Celulares', 'Smartphones de gama media y alta.', 2),
  ('audio', 'Audio', 'Audífonos, parlantes y micrófonos.', 3),
  ('accesorios', 'Accesorios', 'Teclados, mouse, cargadores y más.', 4);

insert into public.brands (slug, name) values
  ('andes', 'Andes Tech'),
  ('kallpa', 'Kallpa'),
  ('wayra', 'Wayra Audio'),
  ('inti', 'Inti Devices');

insert into public.products
  (slug, name, description, category_id, brand_id, price_cents, compare_at_cents, stock, specs, images, is_published)
values
  ('andes-pro-14', 'Andes Pro 14',
   'Laptop liviana de 14" con gran autonomía, ideal para trabajo remoto.',
   (select id from public.categories where slug = 'laptops'), (select id from public.brands where slug = 'andes'),
   429900, 479900, 12,
   '{"Procesador": "8 núcleos 4.5 GHz", "RAM": "16 GB", "Almacenamiento": "512 GB SSD", "Pantalla": "14\" 2.8K 120 Hz", "Batería": "Hasta 14 h", "Peso": "1.3 kg"}',
   '{}', true),
  ('andes-gamer-16', 'Andes Gamer 16',
   'Laptop gamer de 16" con gráfica dedicada y refrigeración avanzada.',
   (select id from public.categories where slug = 'laptops'), (select id from public.brands where slug = 'andes'),
   649900, null, 5,
   '{"Procesador": "12 núcleos 5.0 GHz", "RAM": "32 GB", "Almacenamiento": "1 TB SSD", "Gráfica": "8 GB dedicada", "Pantalla": "16\" QHD 165 Hz"}',
   '{}', true),
  ('kallpa-x5', 'Kallpa X5',
   'Smartphone con cámara triple de 50 MP y carga rápida de 67 W.',
   (select id from public.categories where slug = 'celulares'), (select id from public.brands where slug = 'kallpa'),
   189900, 219900, 30,
   '{"Pantalla": "6.7\" AMOLED 120 Hz", "RAM": "8 GB", "Almacenamiento": "256 GB", "Cámara": "50 + 12 + 8 MP", "Batería": "5000 mAh"}',
   '{}', true),
  ('kallpa-lite', 'Kallpa Lite',
   'Celular de gama media con excelente relación calidad-precio.',
   (select id from public.categories where slug = 'celulares'), (select id from public.brands where slug = 'kallpa'),
   89900, null, 45,
   '{"Pantalla": "6.5\" LCD 90 Hz", "RAM": "6 GB", "Almacenamiento": "128 GB", "Batería": "5000 mAh"}',
   '{}', true),
  ('wayra-anc', 'Wayra ANC',
   'Audífonos inalámbricos con cancelación activa de ruido y 40 h de batería.',
   (select id from public.categories where slug = 'audio'), (select id from public.brands where slug = 'wayra'),
   49900, 59900, 60,
   '{"Tipo": "Over-ear", "Conexión": "Bluetooth 5.3", "Batería": "40 h", "Cancelación de ruido": "Sí"}',
   '{}', true),
  ('wayra-go', 'Wayra Go',
   'Parlante portátil resistente al agua (IP67).',
   (select id from public.categories where slug = 'audio'), (select id from public.brands where slug = 'wayra'),
   19900, null, 80,
   '{"Potencia": "20 W", "Resistencia": "IP67", "Batería": "12 h"}',
   '{}', true),
  ('inti-keys', 'Inti Keys',
   'Teclado mecánico inalámbrico en español latinoamericano.',
   (select id from public.categories where slug = 'accesorios'), (select id from public.brands where slug = 'inti'),
   29900, null, 25,
   '{"Switches": "Marrones", "Distribución": "Español latino", "Conexión": "Bluetooth / USB-C"}',
   '{}', true),
  ('inti-charge-65', 'Inti Charge 65W',
   'Cargador GaN de 65 W con tres puertos.',
   (select id from public.categories where slug = 'accesorios'), (select id from public.brands where slug = 'inti'),
   12900, 15900, 100,
   '{"Potencia": "65 W", "Puertos": "2 USB-C + 1 USB-A", "Tecnología": "GaN"}',
   '{}', true);

insert into public.banners (title, subtitle, link, is_active, sort_order) values
  ('Cyber Ranti', 'Hasta 20% de descuento en laptops seleccionadas', '/productos?categoria=laptops', true, 1),
  ('Paga con Yape', 'Rápido y seguro, sin salir de la tienda', '/productos', true, 2);

-- Pedidos de ejemplo de los últimos 30 días para el dashboard
with sample as (
  select
    gs as n,
    (array['paid', 'shipped', 'delivered', 'paid', 'cancelled'])[1 + (gs % 5)] as status,
    now() - make_interval(days => (gs * 7) % 30, hours => gs % 24) as created_at
  from generate_series(1, 40) gs
),
picked as (
  select s.*, p.id as product_id, p.name, p.price_cents, 1 + (s.n % 2) as qty
  from sample s
  join lateral (
    select id, name, price_cents from public.products
    order by id offset (s.n % 8) limit 1
  ) p on true
),
inserted as (
  insert into public.orders
    (email, status, document_type, shipping_address, subtotal_cents, shipping_cents, total_cents, payment_provider, created_at)
  select
    'cliente' || (n % 15) || '@ejemplo.pe',
    status,
    case when n % 6 = 0 then 'factura' else 'boleta' end,
    jsonb_build_object('departamento', 'Lima', 'provincia', 'Lima', 'distrito', (array['Miraflores', 'San Isidro', 'Surco', 'Los Olivos'])[1 + n % 4]),
    price_cents * qty,
    1500,
    price_cents * qty + 1500,
    (array['culqi', 'izipay', 'mercadopago'])[1 + n % 3],
    created_at
  from picked
  order by n
  returning id, created_at
)
insert into public.order_items (order_id, product_id, product_name, unit_price_cents, quantity)
select i.id, p.product_id, p.name, p.price_cents, p.qty
from inserted i
join picked p on p.created_at = i.created_at;

-- Imágenes (bucket público "media" de Supabase Storage; fotos libres de Unsplash)
update public.categories set image_url = 'categories/' || slug || '.webp';

update public.products set images = case slug
  when 'andes-pro-14' then '{products/andes-pro-14-1.webp,products/andes-pro-14-2.webp}'
  when 'andes-gamer-16' then '{products/andes-gamer-16-1.webp}'
  when 'kallpa-x5' then '{products/kallpa-x5-1.webp,products/kallpa-x5-2.webp}'
  when 'kallpa-lite' then '{products/kallpa-lite-1.webp}'
  when 'wayra-anc' then '{products/wayra-anc-1.webp,products/wayra-anc-2.webp}'
  when 'wayra-go' then '{products/wayra-go-1.webp}'
  when 'inti-keys' then '{products/inti-keys-1.webp}'
  when 'inti-charge-65' then '{products/inti-charge-65w-1.webp}'
  else images
end::text[];

update public.banners set
  placement = 'hero', eyebrow = 'Hasta 20% dscto.',
  image_url = 'banners/cyber-ranti.webp', image_alt = 'Persona jugando en una laptop gamer'
where title = 'Cyber Ranti';

update public.banners set
  placement = 'promo', eyebrow = 'Nuevo',
  image_url = 'banners/yape.webp', image_alt = 'Mano sosteniendo un celular'
where title = 'Paga con Yape';

insert into public.banners (title, subtitle, eyebrow, link, placement, is_active, sort_order) values
  ('Envío gratis desde S/ 500', 'A todo el Perú, en 24 a 72 horas', 'Envíos', '/productos', 'promo', true, 3);
