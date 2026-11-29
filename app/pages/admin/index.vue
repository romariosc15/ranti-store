<script setup lang="ts">
import { getDashboard } from '~/services/analytics'

definePageMeta({ layout: 'admin', middleware: 'staff' })
useSeoMeta({ title: 'Dashboard' })

const client = useSupabaseClient()
const days = ref(30)
const periods = [
  { label: 'Últimos 7 días', value: 7 },
  { label: 'Últimos 30 días', value: 30 },
]

const { data, status, error } = await useAsyncData('dashboard', () => getDashboard(client, days.value), {
  watch: [days],
})

const cards = computed(() => {
  const k = data.value?.kpis
  if (!k) return []
  return [
    { label: 'Ventas', value: formatPEN(k.revenue_cents), icon: 'i-lucide-banknote' },
    { label: 'Pedidos', value: String(k.orders_count), icon: 'i-lucide-receipt' },
    { label: 'Ticket promedio', value: formatPEN(k.avg_ticket_cents), icon: 'i-lucide-shopping-bag' },
    { label: 'Clientes', value: String(k.customers_count), icon: 'i-lucide-users' },
  ]
})

const maxRevenue = computed(() => Math.max(1, ...(data.value?.sales.map(d => d.revenue_cents) ?? [])))
const dayFormatter = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short', timeZone: 'UTC' })
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="text-2xl font-bold">
        Dashboard
      </h1>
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
      title="No se pudieron cargar las analíticas"
      :description="error.message"
    />

    <section
      aria-label="Indicadores"
      :aria-busy="status === 'pending'"
    >
      <ul class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <li
          v-for="card in cards"
          :key="card.label"
        >
          <UCard>
            <div class="flex items-center gap-3">
              <UIcon
                :name="card.icon"
                class="size-6 text-primary"
                aria-hidden="true"
              />
              <div>
                <p class="text-sm text-muted">
                  {{ card.label }}
                </p>
                <p class="text-2xl font-bold">
                  {{ card.value }}
                </p>
              </div>
            </div>
          </UCard>
        </li>
      </ul>
    </section>

    <div class="grid lg:grid-cols-3 gap-6">
      <UCard class="lg:col-span-2">
        <template #header>
          <h2 class="font-semibold">
            Ventas por día
          </h2>
        </template>
        <!-- Gráfico de barras simple + tabla equivalente para lectores de pantalla -->
        <div
          class="flex items-end gap-1 h-48"
          aria-hidden="true"
        >
          <div
            v-for="d in data?.sales"
            :key="d.day"
            class="flex-1 bg-primary/80 rounded-t hover:bg-primary"
            :style="{ height: `${Math.max(2, (d.revenue_cents / maxRevenue) * 100)}%` }"
            :title="`${dayFormatter.format(new Date(d.day))}: ${formatPEN(d.revenue_cents)}`"
          />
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
          <h2 class="font-semibold">
            Productos más vendidos
          </h2>
        </template>
        <ol class="space-y-3">
          <li
            v-for="(item, i) in data?.top"
            :key="item.product_name"
            class="flex justify-between gap-2 text-sm"
          >
            <span>{{ i + 1 }}. {{ item.product_name }} <span class="text-muted">({{ item.units }} u.)</span></span>
            <span class="font-medium">{{ formatPEN(item.revenue_cents) }}</span>
          </li>
        </ol>
      </UCard>
    </div>
  </div>
</template>
