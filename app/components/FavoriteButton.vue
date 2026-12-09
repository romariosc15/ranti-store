<script setup lang="ts">
import { useFavoritesStore } from '~/stores/favorites'

const props = withDefaults(defineProps<{
  product: { id: number, name: string }
  /** icon: round button over the card image. full: button with a label (product page). */
  variant?: 'icon' | 'full'
}>(), { variant: 'full' })

const favorites = useFavoritesStore()
const toast = useToast()

// Favorites live in localStorage: until mounted they are assumed empty so
// that the server and client HTML match
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const saved = computed(() => mounted.value && favorites.has(props.product.id))

function toggle() {
  const added = favorites.toggle(props.product.id)
  toast.add(added
    ? { title: 'Guardado en favoritos', description: props.product.name, color: 'success', icon: 'i-lucide-heart', actions: [{ label: 'Ver favoritos', to: '/favoritos' }] }
    : { title: 'Quitado de favoritos', description: props.product.name, color: 'neutral', icon: 'i-lucide-heart-off' })
}
</script>

<template>
  <UButton
    v-if="variant === 'icon'"
    icon="i-lucide-heart"
    :color="saved ? 'error' : 'neutral'"
    :variant="saved ? 'solid' : 'outline'"
    size="sm"
    class="rounded-full shadow-sm"
    :class="!saved && 'bg-card'"
    :aria-label="saved ? `Quitar ${product.name} de favoritos` : `Guardar ${product.name} en favoritos`"
    :aria-pressed="saved"
    @click="toggle"
  />
  <UButton
    v-else
    icon="i-lucide-heart"
    :color="saved ? 'error' : 'neutral'"
    :variant="saved ? 'soft' : 'outline'"
    :label="saved ? 'En favoritos' : 'Guardar en favoritos'"
    :aria-pressed="saved"
    @click="toggle"
  />
</template>
