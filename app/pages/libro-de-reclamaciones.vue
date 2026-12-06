<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { FetchError } from 'ofetch'
import {
  COMPLAINT_RESPONSE_DAYS,
  complaintSchema,
  DOCUMENT_TYPES,
  type ComplaintResult,
} from '~~/shared/schemas/complaint'

const config = useRuntimeConfig().public
const toast = useToast()

useSeoMeta({
  title: 'Libro de Reclamaciones',
  description: 'Registra un reclamo o queja en el Libro de Reclamaciones virtual de Ranti Store.',
})

const today = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' }).format(new Date())

const state = reactive({
  consumerName: '',
  documentType: 'DNI' as 'DNI' | 'CE' | 'PASAPORTE' | 'RUC',
  documentNumber: '',
  address: '',
  phone: '',
  email: '',
  isMinor: false,
  guardianName: '',
  itemType: 'producto' as 'producto' | 'servicio',
  itemDescription: '',
  orderReference: '',
  claimedAmount: undefined as number | undefined,
  claimType: 'reclamo' as 'reclamo' | 'queja',
  detail: '',
  consumerRequest: '',
  acceptTerms: false,
  website: '',
})

const sending = ref(false)
const result = ref<(ComplaintResult & { snapshot: typeof state }) | null>(null)

async function onSubmit(_event: FormSubmitEvent<unknown>) {
  sending.value = true
  try {
    const res = await $fetch<ComplaintResult>('/api/reclamaciones', { method: 'POST', body: state })
    result.value = { ...res, snapshot: { ...state } }
    await nextTick()
    document.getElementById('hoja-titulo')?.focus()
    window.scrollTo({ top: 0 })
  }
  catch (error) {
    toast.add({
      title: 'No pudimos registrar tu reclamo',
      description: (error instanceof FetchError && error.data?.message) || 'Inténtalo de nuevo en unos minutos.',
      color: 'error',
    })
  }
  finally {
    sending.value = false
  }
}

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima' }).format(new Date(iso))

function printSheet() {
  window.print()
}

const itemTypes = [{ label: 'Producto', value: 'producto' }, { label: 'Servicio', value: 'servicio' }]
const claimTypes = [
  { label: 'Reclamo', value: 'reclamo', description: 'Disconformidad con un producto o servicio adquirido.' },
  { label: 'Queja', value: 'queja', description: 'Malestar con la atención recibida, no relacionado con el producto o servicio.' },
]
</script>

<template>
  <div>
    <PageHeader
      title="Libro de Reclamaciones"
      description="Conforme a lo establecido en el Código de Protección y Defensa del Consumidor, contamos con un Libro de Reclamaciones a tu disposición."
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Libro de Reclamaciones' }]"
    />

    <div class="container-ranti py-10 max-w-4xl">
      <!-- Submitted complaint sheet -->
      <section
        v-if="result"
        aria-labelledby="hoja-titulo"
        class="rounded-2xl border border-default bg-card p-6 md:p-8 space-y-6 print:border-0"
      >
        <UAlert
          color="success"
          variant="soft"
          icon="i-lucide-circle-check"
          title="Tu reclamo fue registrado"
          :description="`Te responderemos al correo ${result.snapshot.email} en un plazo máximo de ${COMPLAINT_RESPONSE_DAYS} días hábiles.`"
          class="print:hidden"
        />
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2
              id="hoja-titulo"
              tabindex="-1"
              class="text-2xl font-extrabold outline-none"
            >
              Hoja de reclamación N.° {{ result.code }}
            </h2>
            <p class="text-muted">
              Registrada el {{ formatDate(result.createdAt) }}
            </p>
          </div>
          <UButton
            icon="i-lucide-printer"
            label="Imprimir o guardar PDF"
            variant="outline"
            class="print:hidden"
            @click="printSheet"
          />
        </div>

        <dl class="grid gap-x-8 gap-y-3 sm:grid-cols-2 text-sm">
          <div class="sm:col-span-2 font-bold text-base border-b border-default pb-1">
            Proveedor
          </div>
          <div>
            <dt class="text-muted">
              Razón social
            </dt><dd>{{ config.companyName }}</dd>
          </div>
          <div>
            <dt class="text-muted">
              RUC
            </dt><dd>{{ config.companyRuc }}</dd>
          </div>
          <div class="sm:col-span-2 font-bold text-base border-b border-default pb-1 pt-2">
            Consumidor
          </div>
          <div>
            <dt class="text-muted">
              Nombre
            </dt><dd>{{ result.snapshot.consumerName }}</dd>
          </div>
          <div>
            <dt class="text-muted">
              Documento
            </dt><dd>{{ result.snapshot.documentType }} {{ result.snapshot.documentNumber }}</dd>
          </div>
          <div>
            <dt class="text-muted">
              Correo
            </dt><dd>{{ result.snapshot.email }}</dd>
          </div>
          <div>
            <dt class="text-muted">
              Domicilio
            </dt><dd>{{ result.snapshot.address }}</dd>
          </div>
          <div class="sm:col-span-2 font-bold text-base border-b border-default pb-1 pt-2">
            Detalle
          </div>
          <div>
            <dt class="text-muted">
              Tipo
            </dt><dd class="capitalize">
              {{ result.snapshot.claimType }} sobre {{ result.snapshot.itemType }}
            </dd>
          </div>
          <div>
            <dt class="text-muted">
              Bien contratado
            </dt><dd>{{ result.snapshot.itemDescription }}</dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-muted">
              Detalle
            </dt><dd class="whitespace-pre-line">
              {{ result.snapshot.detail }}
            </dd>
          </div>
          <div class="sm:col-span-2">
            <dt class="text-muted">
              Pedido del consumidor
            </dt><dd class="whitespace-pre-line">
              {{ result.snapshot.consumerRequest }}
            </dd>
          </div>
        </dl>
        <UButton
          to="/"
          variant="link"
          label="Volver a la tienda"
          class="print:hidden px-0"
        />
      </section>

      <!-- Form -->
      <UForm
        v-else
        :schema="complaintSchema"
        :state="state"
        class="space-y-8"
        @submit="onSubmit"
      >
        <div class="rounded-2xl bg-surface p-5 text-sm grid gap-2 sm:grid-cols-3">
          <p><span class="block text-muted">Fecha</span><strong>{{ today }}</strong></p>
          <p><span class="block text-muted">Razón social</span><strong>{{ config.companyName }}</strong></p>
          <p><span class="block text-muted">RUC</span><strong>{{ config.companyRuc }}</strong></p>
          <p class="sm:col-span-3">
            <span class="block text-muted">Domicilio</span><strong>{{ config.companyAddress }}</strong>
          </p>
        </div>

        <fieldset class="rounded-2xl border border-default bg-card p-6 grid gap-4 sm:grid-cols-2">
          <legend class="px-2 text-lg font-bold">
            1. Identificación del consumidor
          </legend>
          <UFormField
            eager-validation
            label="Nombre completo"
            name="consumerName"
            required
            class="sm:col-span-2"
          >
            <UInput
              v-model="state.consumerName"
              autocomplete="name"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Tipo de documento"
            name="documentType"
            required
          >
            <USelect
              v-model="state.documentType"
              :items="[...DOCUMENT_TYPES]"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Número de documento"
            name="documentNumber"
            required
          >
            <UInput
              v-model="state.documentNumber"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Domicilio"
            name="address"
            required
            class="sm:col-span-2"
          >
            <UInput
              v-model="state.address"
              autocomplete="street-address"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Correo"
            name="email"
            required
          >
            <UInput
              v-model="state.email"
              type="email"
              autocomplete="email"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Celular"
            name="phone"
            hint="Opcional"
          >
            <UInput
              v-model="state.phone"
              type="tel"
              inputmode="numeric"
              maxlength="9"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            name="isMinor"
            class="sm:col-span-2"
          >
            <UCheckbox
              v-model="state.isMinor"
              label="Soy menor de edad"
            />
          </UFormField>
          <UFormField
            v-if="state.isMinor"
            eager-validation
            label="Nombre del padre, madre o apoderado"
            name="guardianName"
            required
            class="sm:col-span-2"
          >
            <UInput
              v-model="state.guardianName"
              class="w-full"
            />
          </UFormField>
        </fieldset>

        <fieldset class="rounded-2xl border border-default bg-card p-6 grid gap-4 sm:grid-cols-2">
          <legend class="px-2 text-lg font-bold">
            2. Identificación del bien contratado
          </legend>
          <UFormField
            eager-validation
            label="Tipo"
            name="itemType"
            required
          >
            <URadioGroup
              v-model="state.itemType"
              :items="itemTypes"
              orientation="horizontal"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Monto reclamado (S/)"
            name="claimedAmount"
            hint="Opcional"
          >
            <UInputNumber
              v-model="state.claimedAmount"
              :min="0"
              :step="0.01"
              :format-options="{ style: 'currency', currency: 'PEN' }"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Descripción del producto o servicio"
            name="itemDescription"
            required
          >
            <UInput
              v-model="state.itemDescription"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="N.° de pedido"
            name="orderReference"
            hint="Opcional"
          >
            <UInput
              v-model="state.orderReference"
              class="w-full"
            />
          </UFormField>
        </fieldset>

        <fieldset class="rounded-2xl border border-default bg-card p-6 space-y-4">
          <legend class="px-2 text-lg font-bold">
            3. Detalle de la reclamación
          </legend>
          <UFormField
            eager-validation
            label="Tipo de reclamación"
            name="claimType"
            required
          >
            <URadioGroup
              v-model="state.claimType"
              :items="claimTypes"
              variant="card"
              orientation="horizontal"
              :ui="{ fieldset: 'grid sm:grid-cols-2 gap-3' }"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Detalle"
            name="detail"
            required
            description="Cuéntanos qué ocurrió, cuándo y cómo."
          >
            <UTextarea
              v-model="state.detail"
              :rows="5"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Pedido del consumidor"
            name="consumerRequest"
            required
            description="¿Qué solución esperas? Por ejemplo: cambio, reparación o devolución."
          >
            <UTextarea
              v-model="state.consumerRequest"
              :rows="3"
              class="w-full"
            />
          </UFormField>
        </fieldset>

        <!-- Honeypot field for bots -->
        <div
          class="hidden"
          aria-hidden="true"
        >
          <label for="lr-website">No llenar</label>
          <input
            id="lr-website"
            v-model="state.website"
            tabindex="-1"
            autocomplete="off"
          >
        </div>

        <div class="space-y-4">
          <UFormField name="acceptTerms">
            <UCheckbox
              v-model="state.acceptTerms"
              label="Declaro que la información proporcionada es verdadera."
            />
          </UFormField>
          <ul class="list-disc pl-5 text-sm text-muted space-y-1">
            <li><strong>Reclamo:</strong> disconformidad relacionada con los productos o servicios.</li>
            <li><strong>Queja:</strong> disconformidad no relacionada con los productos o servicios, o malestar respecto a la atención al público.</li>
            <li>El proveedor responderá en un plazo no mayor a {{ COMPLAINT_RESPONSE_DAYS }} días hábiles.</li>
            <li>La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el Indecopi.</li>
          </ul>
          <UButton
            type="submit"
            size="lg"
            icon="i-lucide-send"
            label="Registrar reclamación"
            :loading="sending"
          />
        </div>
      </UForm>
    </div>
  </div>
</template>
