<script setup lang="ts">
import type { Tables } from '~~/shared/types/database'

const props = defineProps<{ banner: Tables<'banners'>, variant?: 'cyan' | 'blue' }>()
const img = useResponsiveImage()

const gradient = computed(() => props.variant === 'cyan'
  ? 'from-cyan-700 to-blue-800'
  : 'from-blue-700 to-navy-900')
</script>

<template>
  <article
    class="relative overflow-hidden rounded-2xl bg-gradient-to-br p-6 text-white min-h-44 flex flex-col justify-between"
    :class="gradient"
  >
    <img
      v-if="banner.image_url"
      v-bind="img(banner.image_url, 320, '(min-width: 768px) 220px, 50vw')"
      :alt="banner.image_alt ?? ''"
      width="1000"
      height="600"
      loading="lazy"
      class="absolute inset-y-0 right-0 h-full w-1/2 object-cover opacity-90 [mask-image:linear-gradient(to_right,transparent,black_40%)]"
    >
    <div class="relative max-w-[60%]">
      <span
        v-if="banner.eyebrow"
        class="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold"
      >{{ banner.eyebrow }}</span>
      <h2 class="mt-2 text-xl font-bold leading-tight">
        {{ banner.title }}
      </h2>
      <p
        v-if="banner.subtitle"
        class="mt-1 text-sm text-white/90"
      >
        {{ banner.subtitle }}
      </p>
    </div>
    <UButton
      v-if="banner.link"
      :to="banner.link"
      color="neutral"
      class="relative mt-4 self-start bg-white text-navy-950 hover:bg-white/90"
      label="Ver más"
      trailing-icon="i-lucide-arrow-right"
    />
  </article>
</template>
