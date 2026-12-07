<script setup lang="ts">
import { deleteFaq, listAllFaqs, saveOrder, setActive, type FaqRow } from '~/services/admin-content'
import { swapOrder } from '~~/shared/schemas/content'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Preguntas frecuentes' })
useSeoMeta({ title: 'Preguntas frecuentes' })

const client = useSupabaseClient()
const toast = useToast()
const { isReadOnly } = useStaff()

const { data: faqs, status, error, refresh } = await useAsyncData('admin-faqs', () => listAllFaqs(client), {
  default: () => [],
})

const search = ref('')

// Topics in the same order as the public page (by their first question)
const groups = computed(() => {
  const term = search.value.trim().toLowerCase()
  const map = new Map<string, FaqRow[]>()
  for (const faq of faqs.value) map.set(faq.category, [...(map.get(faq.category) ?? []), faq])
  return [...map.entries()]
    .map(([category, items]) => ({
      category,
      items,
      visible: term
        ? items.filter(f => `${f.question} ${f.answer}`.toLowerCase().includes(term))
        : items,
    }))
    .filter(g => g.visible.length)
})

const categories = computed(() => [...new Set(faqs.value.map(f => f.category))])
const total = computed(() => groups.value.reduce((sum, g) => sum + g.visible.length, 0))

// --- Form modal -----------------------------------------------------------
const editing = ref<{ faq?: FaqRow, category?: string } | null>(null)

async function onSaved() {
  editing.value = null
  await refresh()
}

// --- Actions --------------------------------------------------------------
const busy = ref<number | null>(null)

async function run(id: number, action: () => Promise<void>, success: string) {
  busy.value = id
  try {
    await action()
    toast.add({ title: success, color: 'success', icon: 'i-lucide-check' })
    await refresh()
  }
  catch (e) {
    toast.add({ title: 'No se pudo actualizar', description: (e as Error).message, color: 'error' })
  }
  finally {
    busy.value = null
  }
}

function move(items: FaqRow[], faq: FaqRow, direction: -1 | 1) {
  run(faq.id, () => saveOrder(client, 'faqs', swapOrder(items, faq.id, direction)), 'Orden actualizado')
}

function toggle(faq: FaqRow) {
  run(faq.id, () => setActive(client, 'faqs', faq.id, !faq.is_published), faq.is_published ? 'Pregunta oculta' : 'Pregunta publicada')
}

const deleting = ref<FaqRow | null>(null)

async function confirmDelete() {
  const faq = deleting.value
  if (!faq) return
  await run(faq.id, () => deleteFaq(client, faq.id), 'Pregunta eliminada')
  deleting.value = null
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Buscar en preguntas y respuestas"
        aria-label="Buscar preguntas"
        class="w-full sm:w-80"
      />
      <p
        class="text-sm text-muted sm:ml-auto"
        aria-live="polite"
      >
        {{ total }} {{ total === 1 ? 'pregunta' : 'preguntas' }}
      </p>
      <UButton
        to="/preguntas-frecuentes"
        target="_blank"
        label="Ver en la tienda"
        trailing-icon="i-lucide-external-link"
        color="neutral"
        variant="outline"
      />
      <UButton
        label="Nueva pregunta"
        icon="i-lucide-plus"
        @click="editing = {}"
      />
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar las preguntas"
      :description="error.message"
    />

    <USkeleton
      v-if="status === 'pending' && !faqs.length"
      class="h-40 w-full"
    />

    <p
      v-else-if="!groups.length"
      class="rounded-lg border border-dashed border-default p-6 text-center text-sm text-muted"
    >
      {{ search ? 'Ninguna pregunta coincide con la búsqueda.' : 'Todavía no hay preguntas.' }}
    </p>

    <section
      v-for="group in groups"
      :key="group.category"
      class="space-y-3"
    >
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-lg font-semibold text-highlighted">
          {{ group.category }}
          <span class="ml-1 text-sm font-normal text-muted">({{ group.items.length }})</span>
        </h2>
        <UButton
          label="Agregar"
          icon="i-lucide-plus"
          size="sm"
          color="neutral"
          variant="ghost"
          :aria-label="`Agregar pregunta en ${group.category}`"
          @click="editing = { category: group.category }"
        />
      </div>

      <ol class="divide-y divide-default overflow-hidden rounded-lg border border-default">
        <li
          v-for="faq in group.visible"
          :key="faq.id"
          class="flex items-start gap-3 p-3"
        >
          <div
            v-if="!search"
            class="flex flex-col"
          >
            <UButton
              icon="i-lucide-chevron-up"
              size="xs"
              color="neutral"
              variant="ghost"
              :disabled="isReadOnly || group.items[0]?.id === faq.id || busy !== null"
              :aria-label="`Subir: ${faq.question}`"
              @click="move(group.items, faq, -1)"
            />
            <UButton
              icon="i-lucide-chevron-down"
              size="xs"
              color="neutral"
              variant="ghost"
              :disabled="isReadOnly || group.items.at(-1)?.id === faq.id || busy !== null"
              :aria-label="`Bajar: ${faq.question}`"
              @click="move(group.items, faq, 1)"
            />
          </div>

          <div class="min-w-0 flex-1">
            <p
              class="font-medium"
              :class="faq.is_published ? 'text-highlighted' : 'text-muted'"
            >
              {{ faq.question }}
              <UBadge
                v-if="!faq.is_published"
                label="Oculta"
                color="neutral"
                size="sm"
                variant="subtle"
                class="ml-1 align-middle"
              />
            </p>
            <p class="mt-1 line-clamp-2 text-sm text-muted">
              {{ faq.answer }}
            </p>
          </div>

          <div class="flex items-center gap-1">
            <USwitch
              :model-value="faq.is_published"
              :disabled="isReadOnly || busy !== null"
              :loading="busy === faq.id"
              :aria-label="`Publicar: ${faq.question}`"
              class="mr-2"
              @update:model-value="toggle(faq)"
            />
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              :aria-label="`Editar: ${faq.question}`"
              @click="editing = { faq }"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              :disabled="isReadOnly"
              :aria-label="`Eliminar: ${faq.question}`"
              @click="deleting = faq"
            />
          </div>
        </li>
      </ol>
    </section>

    <UModal
      :open="editing !== null"
      :title="editing?.faq ? 'Editar pregunta' : 'Nueva pregunta'"
      :ui="{ content: 'sm:max-w-2xl' }"
      @update:open="value => { if (!value) editing = null }"
    >
      <template #body>
        <AdminFaqForm
          v-if="editing"
          :faq="editing.faq"
          :category="editing.category"
          :categories="categories"
          @saved="onSaved"
          @cancel="editing = null"
        />
      </template>
    </UModal>

    <UModal
      :open="deleting !== null"
      title="Eliminar pregunta"
      :description="deleting ? `«${deleting.question}» se borrará. No se puede deshacer.` : ''"
      @update:open="value => { if (!value) deleting = null }"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            label="Volver"
            color="neutral"
            variant="outline"
            @click="deleting = null"
          />
          <UButton
            label="Eliminar"
            color="error"
            :loading="busy === deleting?.id"
            @click="confirmDelete"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
