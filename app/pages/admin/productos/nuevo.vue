<script setup lang="ts">
import { emptyProduct } from '~~/shared/schemas/product'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Nuevo producto' })
useSeoMeta({ title: 'Nuevo producto' })

const initial = emptyProduct()
</script>

<template>
  <div class="space-y-6">
    <UButton
      to="/admin/productos"
      icon="i-lucide-arrow-left"
      label="Todos los productos"
      color="neutral"
      variant="link"
      class="px-0"
    />
    <AdminProductForm
      :initial="initial"
      @saved="id => navigateTo(`/admin/productos/${id}`, { replace: true })"
    />
  </div>
</template>
