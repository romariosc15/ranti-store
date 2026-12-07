<script setup lang="ts">
import { deleteBanner, listAllBanners, saveOrder, setActive, type BannerRow } from '~/services/admin-content'
import { BANNER_PLACEMENTS, MAX_VISIBLE_PROMOS, swapOrder, type BannerPlacement } from '~~/shared/schemas/content'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Banners' })
useSeoMeta({ title: 'Banners' })

const client = useSupabaseClient()
const toast = useToast()
const mediaUrl = useMediaUrl()
const { isReadOnly } = useStaff()

const { data: banners, status, error, refresh } = await useAsyncData('admin-banners', () => listAllBanners(client), {
  default: () => [],
})

const groups = computed(() => BANNER_PLACEMENTS.map(p => ({
  ...p,
  items: banners.value.filter(b => b.placement === p.value),
})))

/** Promo cards beyond the first active ones are saved but not shown. */
function isHidden(banner: BannerRow): boolean {
  if (!banner.is_active) return true
  if (banner.placement !== 'promo') return false
  const active = banners.value.filter(b => b.placement === 'promo' && b.is_active)
  return active.findIndex(b => b.id === banner.id) >= MAX_VISIBLE_PROMOS
}

// --- Form modal -----------------------------------------------------------
const editing = ref<{ banner?: BannerRow, placement: BannerPlacement } | null>(null)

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

function move(items: BannerRow[], banner: BannerRow, direction: -1 | 1) {
  run(banner.id, () => saveOrder(client, 'banners', swapOrder(items, banner.id, direction)), 'Orden actualizado')
}

function toggle(banner: BannerRow) {
  run(banner.id, () => setActive(client, 'banners', banner.id, !banner.is_active), banner.is_active ? 'Banner desactivado' : 'Banner activado')
}

const deleting = ref<BannerRow | null>(null)

async function confirmDelete() {
  const banner = deleting.value
  if (!banner) return
  await run(banner.id, () => deleteBanner(client, banner), 'Banner eliminado')
  deleting.value = null
}
</script>

<template>
  <div class="space-y-8">
    <p class="text-sm text-muted">
      Los cambios pueden tardar hasta 10 minutos en verse en la portada.
    </p>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar los banners"
      :description="error.message"
    />

    <section
      v-for="group in groups"
      :key="group.value"
      class="space-y-3"
      :aria-labelledby="`grupo-${group.value}`"
    >
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            :id="`grupo-${group.value}`"
            class="text-lg font-semibold text-highlighted"
          >
            {{ group.label }}
          </h2>
          <p class="text-sm text-muted">
            {{ group.description }}
          </p>
        </div>
        <UButton
          label="Nuevo banner"
          icon="i-lucide-plus"
          :variant="group.value === 'hero' ? 'solid' : 'outline'"
          @click="editing = { placement: group.value }"
        />
      </div>

      <USkeleton
        v-if="status === 'pending' && !banners.length"
        class="h-28 w-full"
      />

      <p
        v-else-if="!group.items.length"
        class="rounded-lg border border-dashed border-default p-6 text-center text-sm text-muted"
      >
        No hay banners en esta ubicación.
      </p>

      <ol
        v-else
        class="divide-y divide-default overflow-hidden rounded-lg border border-default"
      >
        <li
          v-for="(banner, i) in group.items"
          :key="banner.id"
          class="flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap"
        >
          <div class="flex flex-col">
            <UButton
              icon="i-lucide-chevron-up"
              size="xs"
              color="neutral"
              variant="ghost"
              :disabled="isReadOnly || i === 0 || busy !== null"
              :aria-label="`Subir ${banner.title}`"
              @click="move(group.items, banner, -1)"
            />
            <UButton
              icon="i-lucide-chevron-down"
              size="xs"
              color="neutral"
              variant="ghost"
              :disabled="isReadOnly || i === group.items.length - 1 || busy !== null"
              :aria-label="`Bajar ${banner.title}`"
              @click="move(group.items, banner, 1)"
            />
          </div>

          <div class="relative h-20 w-36 shrink-0 overflow-hidden rounded-md bg-navy-900">
            <img
              v-if="banner.image_url"
              :src="mediaUrl(banner.image_url)"
              :alt="banner.image_alt ?? ''"
              class="size-full object-cover"
              loading="lazy"
            >
            <span
              v-else
              class="flex size-full items-center justify-center bg-gradient-to-br from-blue-700 to-navy-900 text-xs text-white/80"
            >Sin imagen</span>
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <p class="truncate font-medium text-highlighted">
                {{ banner.title }}
              </p>
              <UBadge
                v-if="banner.eyebrow"
                :label="banner.eyebrow"
                size="sm"
                variant="subtle"
              />
              <UBadge
                v-if="banner.is_active && isHidden(banner)"
                label="No se muestra"
                color="warning"
                size="sm"
                variant="subtle"
                icon="i-lucide-eye-off"
              />
            </div>
            <p
              v-if="banner.subtitle"
              class="truncate text-sm text-muted"
            >
              {{ banner.subtitle }}
            </p>
            <p
              v-if="banner.link"
              class="truncate text-xs text-muted"
            >
              <UIcon
                name="i-lucide-link"
                class="mr-1 size-3 align-[-1px]"
              />{{ banner.link }}
            </p>
          </div>

          <div class="flex items-center gap-1">
            <USwitch
              :model-value="banner.is_active"
              :disabled="isReadOnly || busy !== null"
              :loading="busy === banner.id"
              :aria-label="`Activar ${banner.title}`"
              class="mr-2"
              @update:model-value="toggle(banner)"
            />
            <UButton
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              :aria-label="`Editar ${banner.title}`"
              @click="editing = { banner, placement: banner.placement }"
            />
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              :disabled="isReadOnly"
              :aria-label="`Eliminar ${banner.title}`"
              @click="deleting = banner"
            />
          </div>
        </li>
      </ol>
      <p
        v-if="group.value === 'promo' && group.items.filter(b => b.is_active).length > MAX_VISIBLE_PROMOS"
        class="text-xs text-muted"
      >
        La portada muestra las {{ MAX_VISIBLE_PROMOS }} primeras tarjetas activas; ordénalas para elegir cuáles.
      </p>
    </section>

    <UModal
      :open="editing !== null"
      :title="editing?.banner ? 'Editar banner' : 'Nuevo banner'"
      :ui="{ content: 'sm:max-w-2xl' }"
      @update:open="value => { if (!value) editing = null }"
    >
      <template #body>
        <AdminBannerForm
          v-if="editing"
          :banner="editing.banner"
          :placement="editing.placement"
          @saved="onSaved"
          @cancel="editing = null"
        />
      </template>
    </UModal>

    <UModal
      :open="deleting !== null"
      :title="`Eliminar ${deleting?.title ?? 'banner'}`"
      description="Se borran el banner y su imagen. No se puede deshacer."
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
