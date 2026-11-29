# Ranti Store

Tienda virtual de tecnología para Perú y Latinoamérica, hecha con **Nuxt 4 + Supabase** y desplegada en **Cloudflare Workers**. Proyecto de portafolio con panel de administración, analíticas, SEO, accesibilidad y pruebas.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Nuxt 4 (Vue 3, TypeScript estricto), SSR + caché SWR |
| UI | Nuxt UI 4 (Reka UI) + Tailwind CSS 4 |
| Backend | Supabase: Postgres, Auth, RLS, funciones SQL |
| Hosting | Cloudflare Workers (static assets + KV para caché) |
| SEO | `@nuxtjs/sitemap`, `@nuxtjs/robots`, `nuxt-schema-org` (Product, Offer, Breadcrumb) |
| Calidad | ESLint (+ `vuejs-accessibility`), Vitest, Playwright + axe-core, GitHub Actions |

## Arquitectura

```
app/
  pages/          tienda (/, /productos, /productos/[slug]) y panel (/admin)
  services/       única capa que habla con Supabase (catalog, analytics)
  components/     componentes de la tienda
  middleware/     staff: protege el panel (la seguridad real está en RLS)
shared/
  types/          tipos de la base de datos
  utils/          dinero (PEN, IGV) y validaciones peruanas (DNI, RUC)
server/api/       URLs dinámicas del sitemap
supabase/
  migrations/     esquema, políticas RLS y funciones de analíticas
  seed.sql        datos de demostración
tests/
  unit/  nuxt/    Vitest
  e2e/            Playwright (SEO y accesibilidad WCAG 2.2 AA)
```

**Roles** (`profiles.role`): `customer`, `admin` (control total) y `demo_admin` (ve el panel en solo lectura, pensado para mostrar la demo a clientes).

**Resiliencia:** el catálogo se sirve desde caché (`swr`). Si Supabase falla, la página responde 503 y la caché sigue sirviendo la última versión buena.

## Requisitos

- Node.js **24.15 o superior** (ver `.nvmrc`)
- pnpm
- Una cuenta gratis en [Supabase](https://supabase.com) y en [Cloudflare](https://dash.cloudflare.com)

## Puesta en marcha

```bash
pnpm install
cp .env.example .env        # completa las claves de Supabase
```

### 1. Base de datos (Supabase)

1. Crea un proyecto en Supabase (región recomendada: São Paulo, la más cercana a Perú).
2. Vincula y sube el esquema con los datos demo:

```bash
pnpm exec supabase login
pnpm exec supabase link --project-ref TU_PROJECT_REF
pnpm db:push               # migraciones + seed.sql
pnpm db:types              # regenera shared/types/database.ts
```

3. Crea usuarios en *Authentication → Users* y asigna su rol en el *SQL Editor*:

```sql
update public.profiles set role = 'admin'      where id = (select id from auth.users where email = 'tu@correo.com');
update public.profiles set role = 'demo_admin' where id = (select id from auth.users where email = 'demo@correo.com');
```

### 2. Desarrollo

```bash
pnpm dev                   # http://localhost:3000
```

### 3. Despliegue en Cloudflare

```bash
pnpm exec wrangler login
pnpm deploy                # build + wrangler deploy (crea el KV de caché la primera vez)
```

Luego, en *Workers → ranti-store → Settings → Variables*, agrega `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`, `NUXT_PUBLIC_SITE_URL`, `NUXT_SUPABASE_SECRET_KEY` (como *secret*) y, si quieres, las credenciales demo.

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm preview` | Build y ejecución local en el runtime de Cloudflare (`wrangler dev`) |
| `pnpm deploy` | Build y despliegue a Cloudflare |
| `pnpm lint` / `pnpm lint:fix` | ESLint (incluye reglas de accesibilidad) |
| `pnpm typecheck` | Verificación de tipos |
| `pnpm test` | Pruebas unitarias y de componentes (Vitest) |
| `pnpm test:e2e` | Pruebas E2E, SEO y accesibilidad (Playwright + axe) |
| `pnpm db:push` / `pnpm db:types` | Subir esquema a Supabase / regenerar tipos |

## CI (GitHub Actions)

- **`ci.yml`:** lint, tipos, pruebas y build en cada PR. Las pruebas E2E se activan creando la variable de repositorio `E2E_ENABLED=true` y los secrets `NUXT_PUBLIC_SUPABASE_URL` y `NUXT_PUBLIC_SUPABASE_KEY`.
- **`keep-alive.yml`:** consulta Supabase cada 3 días para que el plan gratis no pause la demo. GitHub desactiva las tareas programadas tras 60 días sin commits en el repositorio; si pasa, reactívala desde la pestaña *Actions*.

## Hoja de ruta

- [x] Carrito (Pinia) y checkout con boleta/factura (DNI/RUC), envío por departamento
- [ ] Selector completo de ubigeo (provincias y distritos)
- [ ] Pagos: Culqi o Izipay (tarjeta + Yape) y Mercado Pago, en modo prueba
- [ ] Edición completa de productos, banners e imágenes en el panel
- [ ] Búsqueda con filtros por especificaciones
- [ ] Analíticas de comportamiento con PostHog (embudo de compra)
- [ ] Facturación electrónica en modo demo (Nubefact)
- [ ] Reinicio nocturno de los datos demo
