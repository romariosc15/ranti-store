<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'

definePageMeta({ layout: 'admin', middleware: 'staff' })
useSeoMeta({ title: 'Productos' })

const client = useSupabaseClient()
const { isReadOnly } = useStaff()
const toast = useToast()

const { data: products, refresh } = await useAsyncData('admin-products', async () => {
  const { data, error } = await client
    .from('products')
    .select('id, name, slug, price_cents, stock, is_published')
    .order('name')
  if (error) throw error
  return data
})

type Row = NonNullable<typeof products.value>[number]

const columns: TableColumn<Row>[] = [
  { accessorKey: 'name', header: 'Producto' },
  { accessorKey: 'price_cents', header: 'Precio', cell: ({ row }) => formatPEN(row.original.price_cents) },
  { accessorKey: 'stock', header: 'Stock' },
  { id: 'published', header: 'Publicado' },
]

async function togglePublished(row: Row) {
  const { error } = await client.from('products').update({ is_published: !row.is_published }).eq('id', row.id)
  if (error) {
    toast.add({ title: 'No se pudo actualizar', description: error.message, color: 'error' })
    return
  }
  toast.add({ title: 'Producto actualizado', color: 'success' })
  await refresh()
}
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold">
      Productos
    </h1>
    <UTable
      :data="products ?? []"
      :columns="columns"
      caption="Listado de productos"
    >
      <template #published-cell="{ row }">
        <USwitch
          :model-value="row.original.is_published"
          :disabled="isReadOnly"
          :aria-label="`Publicar ${row.original.name}`"
          @update:model-value="togglePublished(row.original)"
        />
      </template>
    </UTable>
  </div>
</template>
