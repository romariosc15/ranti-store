<script setup lang="ts">
import { getAdminProduct } from '~/services/admin-products'
import { fromProductRecord } from '~~/shared/schemas/product'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Editar producto' })

const client = useSupabaseClient()
const route = useRoute()
const id = Number(route.params.id)

const { data: product, refresh, error } = await useAsyncData(`admin-product-${id}`, () =>
  Number.isInteger(id) && id > 0 ? getAdminProduct(client, id) : Promise.resolve(null),
)

if (!error.value && !product.value) {
  throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
}

useSeoMeta({ title: () => product.value ? `Editar ${product.value.name}` : 'Editar producto' })

// Re-mount the form after each save so it starts from what is stored
const initial = computed(() => product.value ? fromProductRecord(product.value) : null)
const formKey = computed(() => product.value?.updated_at ?? '')
</script>

<template>
  <div
    v-if="product && initial"
    class="space-y-6"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <UButton
        to="/admin/productos"
        icon="i-lucide-arrow-left"
        label="Todos los productos"
        color="neutral"
        variant="link"
        class="px-0"
      />
      <UButton
        v-if="product.is_published"
        :to="`/productos/${product.slug}`"
        target="_blank"
        label="Ver en la tienda"
        trailing-icon="i-lucide-external-link"
        color="neutral"
        variant="outline"
        size="sm"
      />
    </div>
    <AdminProductForm
      :key="formKey"
      :initial="initial"
      :product-id="product.id"
      @saved="() => refresh()"
    />
  </div>

  <UAlert
    v-else-if="error"
    color="error"
    variant="soft"
    title="No se pudo cargar el producto"
    :description="error.message"
  />
</template>
