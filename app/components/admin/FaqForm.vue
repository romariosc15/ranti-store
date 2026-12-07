<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { createFaq, updateFaq, type FaqRow } from '~/services/admin-content'
import { emptyFaq, faqSchema, fromFaqRecord, toFaqRecord, type FaqData, type FaqInput } from '~~/shared/schemas/content'

const props = defineProps<{
  /** FAQ to edit; without it a new one is created. */
  faq?: FaqRow
  /** Topics already in use, offered as suggestions. */
  categories: string[]
  category?: string
}>()

const emit = defineEmits<{ saved: [], cancel: [] }>()

const client = useSupabaseClient()
const toast = useToast()
const { isReadOnly } = useStaff()

const state = reactive<FaqInput>(props.faq ? fromFaqRecord(props.faq) : emptyFaq(props.category))
const topics = ref([...props.categories])

function onCreateTopic(topic: string) {
  const value = topic.trim()
  if (!value) return
  if (!topics.value.includes(value)) topics.value.push(value)
  state.category = value
}

const saving = ref(false)

async function onSubmit(event: FormSubmitEvent<FaqData>) {
  saving.value = true
  try {
    const record = toFaqRecord(event.data)
    if (props.faq) await updateFaq(client, props.faq.id, record)
    else await createFaq(client, record)
    toast.add({ title: props.faq ? 'Pregunta actualizada' : 'Pregunta creada', color: 'success', icon: 'i-lucide-check' })
    emit('saved')
  }
  catch (e) {
    toast.add({ title: 'No se pudo guardar', description: (e as Error).message, color: 'error' })
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <UForm
    :schema="faqSchema"
    :state="state"
    :disabled="isReadOnly"
    class="space-y-4"
    @submit="onSubmit"
  >
    <UFormField
      label="Tema"
      name="category"
      help="Elige uno existente o escribe uno nuevo."
      required
    >
      <UInputMenu
        v-model="state.category"
        :items="topics"
        create-item
        placeholder="Envíos"
        class="w-full"
        @create="onCreateTopic"
      />
    </UFormField>

    <UFormField
      label="Pregunta"
      name="question"
      required
    >
      <UInput
        v-model="state.question"
        placeholder="¿Hacen envíos a provincias?"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Respuesta"
      name="answer"
      required
    >
      <UTextarea
        v-model="state.answer"
        :rows="5"
        autoresize
        class="w-full"
      />
    </UFormField>

    <UFormField name="isPublished">
      <USwitch
        v-model="state.isPublished"
        label="Publicada"
        description="Visible en /preguntas-frecuentes."
      />
    </UFormField>

    <div class="flex justify-end gap-2 border-t border-default pt-4">
      <UButton
        label="Cancelar"
        color="neutral"
        variant="outline"
        @click="emit('cancel')"
      />
      <UButton
        type="submit"
        :label="faq ? 'Guardar cambios' : 'Crear pregunta'"
        icon="i-lucide-save"
        :loading="saving"
        :disabled="isReadOnly"
      />
    </div>
  </UForm>
</template>
