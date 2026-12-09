<script setup lang="ts">
import { getProductsByIds } from '~/services/catalog'
import { useCartStore } from '~/stores/cart'
import { useCompareStore } from '~/stores/compare'
import { compareSpecs, MAX_COMPARE } from '~~/shared/utils/compare'

useSeoMeta({ title: 'Comparar productos', robots: 'noindex' })

const client = useSupabaseClient()
const compare = useCompareStore()
const cart = useCartStore()
const toast = useToast()
const img = useResponsiveImage()

const ids = computed(() => compare.items.map(i => i.productId))

// The selection lives in localStorage, so products are loaded in the browser
const { data: products, status } = useAsyncData(
  'compare-products',
  () => getProductsByIds(client, ids.value),
  { server: false, default: () => [], watch: [ids] },
)

const onlyDifferences = ref(false)
const specRows = computed(() => compareSpecs(products.value.map(p => (p.specs ?? {}) as Record<string, unknown>)))
const visibleRows = computed(() => onlyDifferences.value ? specRows.value.filter(r => r.differs) : specRows.value)
const differingCount = computed(() => specRows.value.filter(r => r.differs).length)

const prices = computed(() => products.value.map(p => p.price_cents))
const cheapest = computed(() => Math.min(...prices.value))
const pricesDiffer = computed(() => new Set(prices.value).size > 1)

const category = computed(() => compare.category)
const canAddMore = computed(() => compare.count < MAX_COMPARE)

function addToCart(p: (typeof products.value)[number]) {
  const before = cart.find(p.id)?.quantity ?? 0
  const after = cart.add({
    productId: p.id,
    slug: p.slug,
    name: p.name,
    priceCents: p.price_cents,
    image: p.images[0],
    stock: p.stock,
  })
  toast.add(after > before
    ? { title: 'Agregado al carrito', description: p.name, color: 'success', actions: [{ label: 'Ver carrito', to: '/carrito' }] }
    : { title: 'Ya tienes el máximo disponible', description: p.name, color: 'warning' })
}
</script>

<template>
  <div>
    <PageHeader
      title="Comparar productos"
      :description="category ? `Comparando ${category.categoryName.toLowerCase()}: las diferencias aparecen resaltadas.` : undefined"
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Productos', to: '/productos' }, { label: 'Comparar' }]"
    />

    <div class="container-ranti py-8">
      <ClientOnly>
        <!-- Empty -->
        <div
          v-if="compare.count === 0"
          class="rounded-2xl bg-surface py-16 text-center space-y-4"
        >
          <UIcon
            name="i-lucide-git-compare-arrows"
            class="size-12 text-dimmed"
            aria-hidden="true"
          />
          <p class="font-semibold">
            Aún no elegiste productos para comparar
          </p>
          <p class="text-muted max-w-md mx-auto">
            Usa el botón de comparar en las tarjetas o en la ficha de cada producto.
            Puedes comparar hasta {{ MAX_COMPARE }} productos de la misma categoría.
          </p>
          <UButton
            to="/productos"
            label="Ver productos"
          />
        </div>

        <template v-else>
          <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
            <USwitch
              v-model="onlyDifferences"
              :label="`Mostrar solo diferencias (${differingCount})`"
              :disabled="products.length < 2"
            />
            <div class="flex flex-wrap gap-2">
              <UButton
                v-if="canAddMore && category"
                :to="`/productos?categoria=${category.categorySlug}`"
                variant="outline"
                icon="i-lucide-plus"
                :label="`Agregar otro (${compare.count} de ${MAX_COMPARE})`"
              />
              <UButton
                color="neutral"
                variant="ghost"
                icon="i-lucide-trash-2"
                label="Limpiar comparación"
                @click="compare.clear()"
              />
            </div>
          </div>

          <UAlert
            v-if="compare.count === 1"
            class="mb-6"
            color="info"
            variant="soft"
            icon="i-lucide-info"
            title="Agrega al menos un producto más"
            :description="`Elige otro producto de ${category?.categoryName.toLowerCase()} para ver las diferencias.`"
          />

          <p
            v-if="status === 'pending' && !products.length"
            class="text-muted"
            role="status"
          >
            Cargando productos…
          </p>

          <div
            v-else
            class="overflow-x-auto rounded-2xl border border-default bg-card"
          >
            <table class="w-full min-w-[640px] text-sm">
              <caption class="sr-only">
                Comparación de especificaciones; las filas con valores distintos están resaltadas
              </caption>
              <thead>
                <tr class="align-top">
                  <th
                    scope="col"
                    class="sticky left-0 z-10 w-40 bg-card p-4 text-left text-muted font-medium"
                  >
                    Producto
                  </th>
                  <th
                    v-for="p in products"
                    :key="p.id"
                    scope="col"
                    class="p-4 text-left font-normal"
                  >
                    <div class="relative">
                      <UButton
                        class="absolute -right-1 -top-1"
                        icon="i-lucide-x"
                        color="neutral"
                        variant="ghost"
                        size="xs"
                        :aria-label="`Quitar ${p.name} de la comparación`"
                        @click="compare.remove(p.id)"
                      />
                      <div class="mb-3 aspect-square w-28 overflow-hidden rounded-xl bg-surface">
                        <img
                          v-if="p.images[0]"
                          v-bind="img(p.images[0], 112, '112px')"
                          alt=""
                          width="112"
                          height="112"
                          class="size-full object-cover"
                        >
                      </div>
                      <p
                        v-if="p.brand"
                        class="text-xs uppercase tracking-wide text-muted"
                      >
                        {{ p.brand.name }}
                      </p>
                      <NuxtLink
                        :to="`/productos/${p.slug}`"
                        class="font-semibold text-highlighted hover:text-primary"
                      >
                        {{ p.name }}
                      </NuxtLink>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-default">
                <tr :class="pricesDiffer && 'bg-primary/5'">
                  <th
                    scope="row"
                    class="sticky left-0 z-10 bg-inherit p-4 text-left font-semibold"
                  >
                    Precio
                  </th>
                  <td
                    v-for="p in products"
                    :key="p.id"
                    class="p-4"
                  >
                    <span class="text-base font-extrabold text-highlighted">{{ formatPEN(p.price_cents) }}</span>
                    <span
                      v-if="discountPercent(p.price_cents, p.compare_at_cents)"
                      class="ml-2 text-xs text-muted line-through"
                    ><span class="sr-only">Antes:</span>{{ formatPEN(p.compare_at_cents!) }}</span>
                    <UBadge
                      v-if="pricesDiffer && p.price_cents === cheapest"
                      class="ml-2"
                      color="success"
                      variant="solid"
                      label="Mejor precio"
                    />
                  </td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    class="sticky left-0 z-10 bg-card p-4 text-left font-semibold"
                  >
                    Disponibilidad
                  </th>
                  <td
                    v-for="p in products"
                    :key="p.id"
                    class="p-4"
                    :class="p.stock > 0 ? 'text-success' : 'text-error'"
                  >
                    {{ p.stock > 0 ? (p.stock <= 5 ? `¡Solo quedan ${p.stock}!` : 'En stock') : 'Agotado' }}
                  </td>
                </tr>
                <tr
                  v-for="row in visibleRows"
                  :key="row.key"
                  :class="row.differs && 'bg-primary/5'"
                >
                  <th
                    scope="row"
                    class="sticky left-0 z-10 bg-inherit p-4 text-left font-semibold"
                  >
                    {{ row.key }}
                    <span
                      v-if="row.differs"
                      class="sr-only"
                    >(distinto)</span>
                  </th>
                  <td
                    v-for="(value, i) in row.values"
                    :key="i"
                    class="p-4"
                    :class="row.differs && 'font-semibold text-highlighted'"
                  >
                    {{ value ?? '—' }}
                  </td>
                </tr>
                <tr v-if="onlyDifferences && !visibleRows.length">
                  <td
                    :colspan="products.length + 1"
                    class="p-4 text-center text-muted"
                  >
                    Estos productos tienen las mismas especificaciones.
                  </td>
                </tr>
                <tr>
                  <td class="sticky left-0 z-10 bg-card p-4" />
                  <td
                    v-for="p in products"
                    :key="p.id"
                    class="p-4"
                  >
                    <UButton
                      block
                      icon="i-lucide-shopping-cart"
                      :label="p.stock === 0 ? 'Agotado' : 'Agregar al carrito'"
                      :disabled="p.stock === 0"
                      :aria-label="p.stock === 0 ? `Agotado: ${p.name}` : `Agregar al carrito: ${p.name}`"
                      @click="addToCart(p)"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <template #fallback>
          <p
            class="text-muted"
            role="status"
          >
            Cargando comparación…
          </p>
        </template>
      </ClientOnly>
    </div>
  </div>
</template>
