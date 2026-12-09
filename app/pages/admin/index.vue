<script setup lang="ts">
import { getDashboard, listLowStock } from '~/services/analytics'
import { listRecentOrders } from '~/services/orders'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Dashboard' })
useSeoMeta({ title: 'Dashboard' })

const client = useSupabaseClient()
const days = ref(7)
const periods = [
  { label: 'Últimos 7 días', value: 7 },
  { label: 'Últimos 30 días', value: 30 },
]

const { data, status, error } = await useAsyncData('dashboard', () => getDashboard(client, days.value), {
  watch: [days],
})

const { data: side } = await useAsyncData('dashboard-side', async () => {
  const [recent, lowStock] = await Promise.all([listRecentOrders(client, 5), listLowStock(client)])
  return { recent, lowStock }
})

type Trend = { text: string, tone: 'up' | 'down' | 'flat' }

function trend(current: number, previous: number, invert = false): Trend {
  const change = percentChange(current, previous)
  if (change === null) return { text: 'Sin datos del periodo anterior', tone: 'flat' }
  if (change === 0) return { text: 'Igual que el periodo anterior', tone: 'flat' }
  const up = invert ? change < 0 : change > 0
  return { text: `${change > 0 ? '+' : ''}${change} % vs. periodo anterior`, tone: up ? 'up' : 'down' }
}

const cards = computed(() => {
  const k = data.value?.kpis
  const p = data.value?.previous
  if (!k || !p) return []
  return [
    { label: 'Ventas', value: formatPEN(k.revenue_cents), icon: 'i-lucide-banknote', trend: trend(k.revenue_cents, p.revenue_cents) },
    { label: 'Pedidos', value: String(k.orders_count), icon: 'i-lucide-receipt', trend: trend(k.orders_count, p.orders_count) },
    { label: 'Ticket promedio', value: formatPEN(k.avg_ticket_cents), icon: 'i-lucide-shopping-bag', trend: trend(k.avg_ticket_cents, p.avg_ticket_cents) },
    { label: 'Clientes', value: String(k.customers_count), icon: 'i-lucide-users', trend: trend(k.customers_count, p.customers_count) },
  ]
})

const toneClass: Record<Trend['tone'], string> = {
  up: 'text-success',
  down: 'text-error',
  flat: 'text-muted',
}
const toneIcon: Record<Trend['tone'], string> = {
  up: 'i-lucide-trending-up',
  down: 'i-lucide-trending-down',
  flat: 'i-lucide-minus',
}

const maxRevenue = computed(() => Math.max(1, ...(data.value?.sales.map(d => d.revenue_cents) ?? [])))
const dayFormatter = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', timeZone: 'UTC' })
const timeFormatter = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' })
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <p class="text-sm text-muted">
        Ventas pagadas, enviadas o entregadas del periodo.
      </p>
      <USelect
        v-model="days"
        :items="periods"
        aria-label="Periodo"
        class="w-48"
      />
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar las analíticas"
      :description="error.message"
    />

    <section
      aria-label="Indicadores"
      :aria-busy="status === 'pending'"
    >
      <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <li
          v-for="card in cards"
          :key="card.label"
        >
          <UCard :ui="{ body: 'sm:p-5' }">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm text-muted">
                  {{ card.label }}
                </p>
                <p class="mt-1 text-2xl font-bold text-highlighted tabular-nums">
                  {{ card.value }}
                </p>
              </div>
              <span class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10">
                <UIcon
                  :name="card.icon"
                  class="size-5 text-primary"
                  aria-hidden="true"
                />
              </span>
            </div>
            <p
              class="mt-3 flex items-center gap-1 text-xs font-medium"
              :class="toneClass[card.trend.tone]"
            >
              <UIcon
                :name="toneIcon[card.trend.tone]"
                class="size-4"
                aria-hidden="true"
              />
              {{ card.trend.text }}
            </p>
          </UCard>
        </li>
      </ul>
    </section>

    <div class="grid gap-6 lg:grid-cols-3">
      <UCard class="lg:col-span-2">
        <template #header>
          <h2 class="font-semibold">
            Ventas por día
          </h2>
        </template>
        <!-- Simple bar chart + equivalent table for screen readers -->
        <div
          class="flex h-48 items-end gap-1"
          aria-hidden="true"
        >
          <div
            v-for="d in data?.sales"
            :key="d.day"
            class="flex-1 rounded-t bg-primary/80 hover:bg-primary"
            :style="{ height: `${Math.max(2, (d.revenue_cents / maxRevenue) * 100)}%` }"
            :title="`${dayFormatter.format(new Date(d.day))}: ${formatPEN(d.revenue_cents)}`"
          />
        </div>
        <div
          class="mt-2 flex justify-between text-xs text-muted"
          aria-hidden="true"
        >
          <span>{{ data?.sales[0] ? dayFormatter.format(new Date(data.sales[0].day)) : '' }}</span>
          <span>Hoy</span>
        </div>
        <table class="sr-only">
          <caption>Ventas por día</caption>
          <thead>
            <tr>
              <th scope="col">
                Día
              </th>
              <th scope="col">
                Ventas
              </th>
              <th scope="col">
                Pedidos
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="d in data?.sales"
              :key="d.day"
            >
              <td>{{ dayFormatter.format(new Date(d.day)) }}</td>
              <td>{{ formatPEN(d.revenue_cents) }}</td>
              <td>{{ d.orders_count }}</td>
            </tr>
          </tbody>
        </table>
      </UCard>

      <UCard>
        <template #header>
          <h2 class="flex items-center gap-2 font-semibold">
            <UIcon
              name="i-lucide-triangle-alert"
              class="size-5 text-warning"
              aria-hidden="true"
            />
            Stock bajo
          </h2>
        </template>
        <p
          v-if="!side?.lowStock.length"
          class="text-sm text-muted"
        >
          Todo el catálogo tiene stock suficiente.
        </p>
        <ul
          v-else
          class="divide-y divide-default"
        >
          <li
            v-for="product in side.lowStock"
            :key="product.id"
            class="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
          >
            <div class="min-w-0">
              <p class="truncate">
                {{ product.name }}
              </p>
              <p
                v-if="product.waiting"
                class="flex items-center gap-1 text-xs text-muted"
              >
                <UIcon
                  name="i-lucide-bell-ring"
                  class="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {{ waitingLabel(product.waiting) }}
              </p>
            </div>
            <UBadge
              :color="product.stock === 0 ? 'error' : 'warning'"
              variant="subtle"
              :label="product.stock === 0 ? 'Agotado' : `${product.stock} und.`"
            />
          </li>
        </ul>
      </UCard>
    </div>

    <div class="grid gap-6 lg:grid-cols-3">
      <UCard
        class="lg:col-span-2"
        :ui="{ body: 'p-0 sm:p-0' }"
      >
        <template #header>
          <div class="flex items-center justify-between gap-3">
            <h2 class="font-semibold">
              Pedidos recientes
            </h2>
            <UButton
              to="/admin/pedidos"
              label="Ver todos"
              trailing-icon="i-lucide-arrow-right"
              variant="link"
              size="sm"
            />
          </div>
        </template>
        <ul class="divide-y divide-default">
          <li
            v-for="order in side?.recent"
            :key="order.id"
          >
            <NuxtLink
              :to="`/admin/pedidos/${order.number}`"
              class="flex items-center gap-3 px-4 py-3 hover:bg-elevated/60 sm:px-6"
            >
              <span class="w-14 shrink-0 font-medium text-primary">{{ formatOrderNumber(order.number) }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium text-highlighted">{{ order.customer_name ?? order.email }}</span>
                <span class="block text-xs text-muted">{{ timeFormatter.format(new Date(order.created_at)) }}</span>
              </span>
              <span class="hidden text-sm font-medium tabular-nums sm:block">{{ formatPEN(order.total_cents) }}</span>
              <UBadge
                :color="ORDER_STATUS[order.status].color"
                :label="ORDER_STATUS[order.status].label"
                variant="subtle"
                class="shrink-0"
              />
            </NuxtLink>
          </li>
        </ul>
      </UCard>

      <UCard>
        <template #header>
          <h2 class="font-semibold">
            Productos más vendidos
          </h2>
        </template>
        <p
          v-if="!data?.top.length"
          class="text-sm text-muted"
        >
          Sin ventas en este periodo.
        </p>
        <ol
          v-else
          class="space-y-3"
        >
          <li
            v-for="(item, i) in data.top"
            :key="item.product_name"
            class="flex justify-between gap-2 text-sm"
          >
            <span class="min-w-0">{{ i + 1 }}. {{ item.product_name }} <span class="text-muted">({{ item.units }} u.)</span></span>
            <span class="shrink-0 font-medium tabular-nums">{{ formatPEN(item.revenue_cents) }}</span>
          </li>
        </ol>
      </UCard>
    </div>
  </div>
</template>
