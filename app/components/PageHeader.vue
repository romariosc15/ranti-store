<script setup lang="ts">
defineProps<{
  title: string
  description?: string
  breadcrumbs?: { label: string, to?: string }[]
}>()
</script>

<template>
  <div class="bg-surface border-b border-default">
    <div class="container-ranti py-8">
      <nav
        v-if="breadcrumbs?.length"
        aria-label="Migas de pan"
      >
        <ol class="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <li
            v-for="(crumb, i) in breadcrumbs"
            :key="i"
            class="flex items-center gap-1.5"
          >
            <NuxtLink
              v-if="crumb.to"
              :to="crumb.to"
              class="hover:text-primary"
            >
              {{ crumb.label }}
            </NuxtLink>
            <span
              v-else
              aria-current="page"
              class="font-medium text-highlighted"
            >{{ crumb.label }}</span>
            <UIcon
              v-if="i < breadcrumbs.length - 1"
              name="i-lucide-chevron-right"
              class="size-4"
              aria-hidden="true"
            />
          </li>
        </ol>
      </nav>
      <h1 class="mt-2 text-3xl md:text-4xl font-extrabold tracking-tight text-highlighted">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="mt-2 text-muted max-w-2xl"
      >
        {{ description }}
      </p>
    </div>
  </div>
</template>
