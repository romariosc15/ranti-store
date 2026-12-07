<script setup lang="ts">
import type { FormErrorEvent, FormSubmitEvent } from '@nuxt/ui'
import { createBanner, updateBanner, type BannerRow } from '~/services/admin-content'
import { removeMediaImages, uploadMediaImage, validateImageFile } from '~/services/media'
import {
  BANNER_PLACEMENTS,
  bannerSchema,
  emptyBanner,
  fromBannerRecord,
  toBannerRecord,
  type BannerData,
  type BannerInput,
  type BannerPlacement,
} from '~~/shared/schemas/content'
import { slugify } from '~~/shared/schemas/product'

const props = defineProps<{
  /** Banner to edit; without it a new one is created. */
  banner?: BannerRow
  placement?: BannerPlacement
}>()

const emit = defineEmits<{ saved: [], cancel: [] }>()

const client = useSupabaseClient()
const toast = useToast()
const mediaUrl = useMediaUrl()
const { isReadOnly } = useStaff()

const state = reactive<BannerInput>(props.banner ? fromBannerRecord(props.banner) : emptyBanner(props.placement))
const originalImage = props.banner?.image_url ?? null

const placementItems: { label: string, value: BannerPlacement }[] = BANNER_PLACEMENTS.map(p => ({ label: p.label, value: p.value }))
const placementHelp = computed(() => BANNER_PLACEMENTS.find(p => p.value === state.placement)?.description)

// --- Image ----------------------------------------------------------------
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const uploading = ref(false)
// Uploaded in this visit and not saved yet: removed when the form closes
const unsavedUploads = new Set<string>()

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const invalid = validateImageFile(file)
  if (invalid) {
    toast.add({ title: 'Imagen no válida', description: invalid, color: 'error' })
    return
  }
  uploading.value = true
  try {
    const path = await uploadMediaImage(client, file, 'banners', slugify(state.title ?? '') || 'banner', 2000)
    unsavedUploads.add(path)
    state.imageUrl = path
  }
  catch (e) {
    toast.add({ title: 'No se pudo subir la imagen', description: (e as Error).message, color: 'error' })
  }
  finally {
    uploading.value = false
  }
}

// --- Save -----------------------------------------------------------------
const saving = ref(false)
let saved = false

async function onSubmit(event: FormSubmitEvent<BannerData>) {
  saving.value = true
  try {
    const record = toBannerRecord(event.data)
    if (props.banner) await updateBanner(client, props.banner.id, record)
    else await createBanner(client, record)

    // The previous image is deleted once the change is saved
    saved = true
    unsavedUploads.delete(record.image_url ?? '')
    if (originalImage && originalImage !== record.image_url) unsavedUploads.add(originalImage)
    toast.add({
      title: props.banner ? 'Banner actualizado' : 'Banner creado',
      description: 'La portada puede tardar hasta 10 minutos en actualizarse.',
      color: 'success',
      icon: 'i-lucide-check',
    })
    emit('saved')
  }
  catch (e) {
    toast.add({ title: 'No se pudo guardar', description: (e as Error).message, color: 'error' })
  }
  finally {
    saving.value = false
  }
}

function onError(event: FormErrorEvent) {
  const first = event.errors[0]
  if (first?.id) document.getElementById(first.id)?.focus()
}

onBeforeUnmount(() => {
  // Saved: drop the replaced image. Not saved: drop what was uploaded here.
  if (!saved) unsavedUploads.delete(originalImage ?? '')
  if (unsavedUploads.size) removeMediaImages(client, [...unsavedUploads], 'banners')
})
</script>

<template>
  <UForm
    :schema="bannerSchema"
    :state="state"
    :disabled="isReadOnly"
    class="space-y-4"
    @submit="onSubmit"
    @error="onError"
  >
    <UFormField
      label="Ubicación"
      name="placement"
      :help="placementHelp"
      required
    >
      <USelect
        v-model="state.placement"
        :items="placementItems"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Imagen"
      name="imageUrl"
      :required="state.placement === 'hero'"
    >
      <div class="space-y-2">
        <div
          v-if="state.imageUrl"
          class="relative overflow-hidden rounded-lg border border-default bg-elevated"
        >
          <img
            :src="mediaUrl(state.imageUrl)"
            :alt="state.imageAlt || 'Vista previa del banner'"
            class="aspect-[2/1] w-full object-cover"
          >
        </div>
        <div class="flex flex-wrap gap-2">
          <UButton
            :label="state.imageUrl ? 'Cambiar imagen' : 'Subir imagen'"
            icon="i-lucide-upload"
            color="neutral"
            variant="outline"
            size="sm"
            :loading="uploading"
            :disabled="isReadOnly"
            @click="fileInput?.click()"
          />
          <UButton
            v-if="state.imageUrl && state.placement === 'promo'"
            label="Quitar imagen"
            icon="i-lucide-trash-2"
            color="error"
            variant="ghost"
            size="sm"
            :disabled="isReadOnly"
            @click="state.imageUrl = null"
          />
        </div>
        <input
          ref="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          class="sr-only"
          tabindex="-1"
          aria-hidden="true"
          @change="onFile"
        >
      </div>
    </UFormField>

    <UFormField
      v-if="state.imageUrl"
      label="Descripción de la imagen"
      name="imageAlt"
      help="Para lectores de pantalla y buscadores."
      required
    >
      <UInput
        v-model="state.imageAlt"
        placeholder="Laptop abierta sobre un escritorio"
        class="w-full"
      />
    </UFormField>

    <div class="grid gap-4 sm:grid-cols-3">
      <UFormField
        label="Etiqueta"
        name="eyebrow"
        help="Opcional, p. ej. «-20%»."
      >
        <UInput
          v-model="state.eyebrow"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Título"
        name="title"
        required
        class="sm:col-span-2"
      >
        <UInput
          v-model="state.title"
          class="w-full"
        />
      </UFormField>
    </div>

    <UFormField
      label="Subtítulo"
      name="subtitle"
    >
      <UInput
        v-model="state.subtitle"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Enlace del botón"
      name="link"
      help="Ruta de la tienda (p. ej. /productos?categoria=laptops) o dirección web completa. Vacío = sin botón."
    >
      <UInput
        v-model="state.link"
        placeholder="/productos"
        class="w-full"
      />
    </UFormField>

    <UFormField name="isActive">
      <USwitch
        v-model="state.isActive"
        label="Activo"
        description="Visible en la portada."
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
        :label="banner ? 'Guardar cambios' : 'Crear banner'"
        icon="i-lucide-save"
        :loading="saving"
        :disabled="isReadOnly || uploading"
      />
    </div>
  </UForm>
</template>
