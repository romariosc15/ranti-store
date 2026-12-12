<script setup lang="ts">
useSeoMeta({
  title: 'Nosotros',
  description: 'Conoce Ranti Store: tecnología original con garantía, precios en soles y envíos a todo el Perú.',
})
useSchemaOrg([defineWebPage({ '@type': 'AboutPage' })])

const stats = [
  { value: '25', label: 'departamentos con envío' },
  { value: '12 meses', label: 'de garantía oficial' },
  { value: '24-72 h', label: 'tiempo de entrega' },
  { value: '100%', label: 'productos originales' },
]

const values = [
  { icon: 'i-lucide-badge-check', title: 'Originalidad garantizada', text: 'Trabajamos solo con distribuidores autorizados. Cada producto viene sellado y con garantía oficial.' },
  { icon: 'i-lucide-handshake', title: 'Asesoría honesta', text: 'Te recomendamos lo que de verdad necesitas, no lo más caro. Pregúntanos antes de comprar.' },
  { icon: 'i-lucide-receipt-text', title: 'Todo en regla', text: 'Precios en soles con IGV, boleta o factura electrónica y Libro de Reclamaciones a tu disposición.' },
  { icon: 'i-lucide-map-pin', title: 'Hecho para el Perú', text: 'Pagos con tarjeta y Yape, envíos a todo el país y atención por WhatsApp en tu idioma.' },
]
</script>

<template>
  <div>
    <PageHeader
      title="Nosotros"
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Nosotros' }]"
    />

    <div class="container-ranti py-12 space-y-16">
      <section
        class="grid gap-10 lg:grid-cols-2 items-center"
        aria-labelledby="story-title"
      >
        <div class="space-y-4">
          <p class="text-sm font-semibold uppercase tracking-wide text-primary">
            Nuestra historia
          </p>
          <h2
            id="story-title"
            class="text-3xl md:text-4xl font-extrabold tracking-tight"
          >
            Tecnología que te acompaña, con la confianza de comprar cerca
          </h2>
          <p class="text-muted text-lg">
            <strong class="text-highlighted">Ranti</strong> significa <em>intercambio</em> en quechua.
            Nacimos con una idea simple: que comprar tecnología en el Perú sea tan fácil y seguro
            como hacerlo en la tienda de tu barrio, pero con todo el catálogo a un clic.
          </p>
          <p class="text-muted">
            Seleccionamos laptops, celulares, audio y accesorios de marcas confiables, los vendemos
            con precios claros en soles y los llevamos a cualquier rincón del país.
          </p>
        </div>
        <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 to-primary-700 p-10 text-white min-h-72 flex flex-col justify-end">
          <UIcon
            name="i-lucide-arrow-left-right"
            class="absolute right-8 top-8 size-24 opacity-20"
            aria-hidden="true"
          />
          <p class="text-2xl font-bold leading-snug">
            “Queremos que cada compra sea un buen intercambio: tú recibes tecnología de calidad
            y nosotros, tu confianza.”
          </p>
          <p class="mt-4 text-white/80">
            Equipo Ranti Store
          </p>
        </div>
      </section>

      <section aria-label="Ranti en números">
        <ul class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <li
            v-for="s in stats"
            :key="s.label"
            class="rounded-2xl bg-surface p-6 text-center"
          >
            <p class="text-3xl font-extrabold text-primary">
              {{ s.value }}
            </p>
            <p class="mt-1 text-sm text-muted">
              {{ s.label }}
            </p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="values-title">
        <h2
          id="values-title"
          class="text-3xl font-extrabold tracking-tight mb-6"
        >
          Lo que nos define
        </h2>
        <ul class="grid gap-4 sm:grid-cols-2">
          <li
            v-for="v in values"
            :key="v.title"
            class="flex gap-4 rounded-2xl border border-default bg-card p-6"
          >
            <span class="size-12 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center">
              <UIcon
                :name="v.icon"
                class="size-6 text-primary"
                aria-hidden="true"
              />
            </span>
            <span>
              <span class="block text-lg font-bold">{{ v.title }}</span>
              <span class="mt-1 block text-muted">{{ v.text }}</span>
            </span>
          </li>
        </ul>
      </section>

      <section class="rounded-2xl bg-gradient-to-r from-navy-950 to-navy-800 p-8 md:p-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <h2 class="text-2xl md:text-3xl font-extrabold">
            ¿Listo para encontrar tu próximo equipo?
          </h2>
          <p class="mt-2 text-white/85">
            Explora el catálogo o escríbenos y te asesoramos.
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <UButton
            to="/productos"
            size="lg"
            color="neutral"
            class="bg-white text-navy-950 hover:bg-white/90"
            label="Ver productos"
          />
          <UButton
            to="/contacto"
            size="lg"
            variant="outline"
            color="neutral"
            class="text-white ring-white/60 hover:bg-white/10"
            label="Contáctanos"
          />
        </div>
      </section>
    </div>
  </div>
</template>
