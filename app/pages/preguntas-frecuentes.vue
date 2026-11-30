<script setup lang="ts">
import type { Tables } from '~~/shared/types/database'

const client = useSupabaseClient()

const { data: faqs, error } = await useAsyncData('faqs', async () => {
  const { data, error } = await client.from('faqs').select('*').eq('is_published', true).order('sort_order')
  if (error) throw error
  return data
})
throwIfUnavailable(error)

const groups = computed(() => {
  const map = new Map<string, Tables<'faqs'>[]>()
  for (const f of faqs.value ?? []) map.set(f.category, [...(map.get(f.category) ?? []), f])
  return [...map.entries()].map(([category, items]) => ({
    category,
    id: `faq-${category.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}`,
    items: items.map(f => ({ label: f.question, content: f.answer, value: String(f.id) })),
  }))
})

useSeoMeta({
  title: 'Preguntas frecuentes',
  description: 'Envíos a todo el Perú, medios de pago, boletas y facturas, garantía y devoluciones en Ranti Store.',
})

// Datos estructurados FAQPage: Google puede mostrar las respuestas en los resultados
useSchemaOrg([
  defineWebPage({ '@type': 'FAQPage' }),
  ...(faqs.value ?? []).map(f => defineQuestion({ name: f.question, acceptedAnswer: f.answer })),
])
</script>

<template>
  <div>
    <PageHeader
      title="Preguntas frecuentes"
      description="Resolvemos las dudas más comunes sobre envíos, pagos, comprobantes y garantía."
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Preguntas frecuentes' }]"
    />

    <div class="container-ranti py-10 grid gap-10 lg:grid-cols-[220px_1fr]">
      <nav
        aria-label="Temas"
        class="hidden lg:block"
      >
        <ul class="sticky top-4 space-y-1 text-sm">
          <li
            v-for="g in groups"
            :key="g.id"
          >
            <a
              :href="`#${g.id}`"
              class="block rounded-md px-3 py-2 hover:bg-elevated hover:text-primary"
            >{{ g.category }}</a>
          </li>
        </ul>
      </nav>

      <div class="space-y-10">
        <section
          v-for="g in groups"
          :key="g.id"
          :aria-labelledby="g.id"
        >
          <h2
            :id="g.id"
            class="mb-3 text-xl font-extrabold scroll-mt-4"
          >
            {{ g.category }}
          </h2>
          <div class="rounded-2xl border border-default bg-card px-5">
            <UAccordion
              :items="g.items"
              type="multiple"
              :ui="{ trigger: 'text-base font-semibold py-4', body: 'text-muted pb-4' }"
            />
          </div>
        </section>

        <div class="rounded-2xl bg-surface p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-lg font-bold">
              ¿No encontraste tu respuesta?
            </h2>
            <p class="text-muted">
              Escríbenos y te ayudamos personalmente.
            </p>
          </div>
          <UButton
            to="/contacto"
            label="Ir a Contacto"
            trailing-icon="i-lucide-arrow-right"
          />
        </div>
      </div>
    </div>
  </div>
</template>
