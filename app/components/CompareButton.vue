<script setup lang="ts">
import type { ProductSummary } from '~/services/catalog'
import { type CompareItem, useCompareStore } from '~/stores/compare'
import { MAX_COMPARE } from '~~/shared/utils/compare'

const props = withDefaults(defineProps<{
  product: ProductSummary
  /** icon: round button over the card image. full: button with a label (product page). */
  variant?: 'icon' | 'full'
}>(), { variant: 'full' })

const compare = useCompareStore()
const toast = useToast()

// The selection lives in localStorage: until mounted it is assumed empty so
// that the server and client HTML match
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const selected = computed(() => mounted.value && compare.has(props.product.id))

const item = computed<CompareItem | null>(() => props.product.category
  ? {
      productId: props.product.id,
      slug: props.product.slug,
      name: props.product.name,
      image: props.product.images[0],
      categorySlug: props.product.category.slug,
      categoryName: props.product.category.name,
    }
  : null)

const goToComparison = { label: 'Comparar ahora', to: '/comparar' }

function toggle() {
  if (!item.value) return
  const result = compare.toggle(item.value)

  if (result === 'added') {
    toast.add({
      title: 'Agregado a la comparación',
      description: props.product.name,
      color: 'success',
      actions: compare.count >= 2 ? [goToComparison] : undefined,
    })
  }
  else if (result === 'other-category') {
    const current = compare.category?.categoryName ?? ''
    toast.add({
      title: 'Solo puedes comparar productos de la misma categoría',
      description: `Estás comparando ${current.toLowerCase()}. ¿Quieres empezar una nueva comparación con ${props.product.name}?`,
      color: 'warning',
      actions: [{ label: 'Nueva comparación', onClick: () => item.value && compare.startWith(item.value) }],
    })
  }
  else if (result === 'full') {
    toast.add({
      title: `Puedes comparar hasta ${MAX_COMPARE} productos`,
      description: 'Quita uno de la barra de comparación para agregar este.',
      color: 'warning',
      actions: [goToComparison],
    })
  }
}
</script>

<template>
  <UButton
    v-if="item && variant === 'icon'"
    :icon="selected ? 'i-lucide-check' : 'i-lucide-git-compare-arrows'"
    :color="selected ? 'primary' : 'neutral'"
    :variant="selected ? 'solid' : 'outline'"
    size="sm"
    class="rounded-full shadow-sm"
    :class="!selected && 'bg-card'"
    :aria-label="selected ? `Quitar ${product.name} de la comparación` : `Comparar ${product.name}`"
    :aria-pressed="selected"
    @click="toggle"
  />
  <UButton
    v-else-if="item"
    :icon="selected ? 'i-lucide-check' : 'i-lucide-git-compare-arrows'"
    :variant="selected ? 'soft' : 'outline'"
    :label="selected ? 'En la comparación' : 'Comparar'"
    :aria-pressed="selected"
    @click="toggle"
  />
</template>
