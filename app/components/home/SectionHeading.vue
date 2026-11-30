<script setup lang="ts">
defineProps<{ id: string, title: string, icon?: string, link?: { label: string, to: string } }>()
</script>

<template>
  <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div class="flex flex-wrap items-center gap-3">
      <UIcon
        v-if="icon"
        :name="icon"
        class="size-7 text-primary"
        aria-hidden="true"
      />
      <h2
        :id="id"
        class="text-2xl md:text-3xl font-extrabold tracking-tight text-highlighted"
      >
        {{ title }}
      </h2>
      <slot name="extra" />
    </div>
    <UButton
      v-if="link"
      :to="link.to"
      variant="link"
      :label="link.label"
      trailing-icon="i-lucide-arrow-right"
    />
  </div>
</template>
