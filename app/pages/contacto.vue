<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { FetchError } from 'ofetch'
import { CONTACT_SUBJECTS, contactSchema } from '~~/shared/schemas/contact'

const config = useRuntimeConfig().public
const toast = useToast()

useSeoMeta({
  title: 'Contacto',
  description: 'Escríbenos por WhatsApp, correo o el formulario de contacto. Te respondemos en menos de 24 horas hábiles.',
})
useSchemaOrg([defineWebPage({ '@type': 'ContactPage' })])

const initialState = () => ({
  name: '',
  email: '',
  phone: '',
  subject: undefined as 'ventas' | 'pedido' | 'garantia' | 'otro' | undefined,
  message: '',
  acceptPrivacy: false,
  website: '',
})
const state = reactive(initialState())
const sending = ref(false)
const sent = ref(false)

async function onSubmit(_event: FormSubmitEvent<unknown>) {
  sending.value = true
  try {
    await $fetch('/api/contacto', { method: 'POST', body: state })
    sent.value = true
    Object.assign(state, initialState())
  }
  catch (error) {
    toast.add({
      title: 'No pudimos enviar tu mensaje',
      description: (error instanceof FetchError && error.data?.message) || 'Inténtalo de nuevo en unos minutos.',
      color: 'error',
    })
  }
  finally {
    sending.value = false
  }
}

const channels = computed(() => [
  config.whatsappNumber && {
    icon: 'i-lucide-message-circle',
    title: 'WhatsApp',
    text: 'Respuesta inmediata en horario de atención',
    href: `https://wa.me/${config.whatsappNumber}`,
    cta: 'Escribir por WhatsApp',
  },
  {
    icon: 'i-lucide-mail',
    title: 'Correo',
    text: config.contactEmail,
    href: `mailto:${config.contactEmail}`,
    cta: 'Enviar correo',
  },
  config.contactPhone && {
    icon: 'i-lucide-phone',
    title: 'Teléfono',
    text: config.contactPhone,
    href: `tel:${config.contactPhone}`,
    cta: 'Llamar',
  },
].filter(Boolean) as { icon: string, title: string, text: string, href: string, cta: string }[])
</script>

<template>
  <div>
    <PageHeader
      title="Contáctanos"
      description="¿Tienes dudas sobre un producto, tu pedido o una garantía? Estamos para ayudarte."
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Contacto' }]"
    />

    <div class="container-ranti py-10 grid gap-10 lg:grid-cols-[1fr_380px]">
      <section
        aria-labelledby="form-title"
        class="rounded-2xl border border-default bg-card p-6 md:p-8"
      >
        <h2
          id="form-title"
          class="text-2xl font-extrabold"
        >
          Envíanos un mensaje
        </h2>
        <p class="mt-1 text-muted">
          Te respondemos en menos de 24 horas hábiles.
        </p>

        <UAlert
          v-if="sent"
          class="mt-6"
          color="success"
          variant="soft"
          icon="i-lucide-circle-check"
          title="¡Mensaje enviado!"
          description="Gracias por escribirnos. Te responderemos pronto al correo que indicaste."
          role="status"
        />

        <UForm
          :schema="contactSchema"
          :state="state"
          class="mt-6 grid gap-4 sm:grid-cols-2"
          @submit="onSubmit"
        >
          <UFormField
            eager-validation
            label="Nombre completo"
            name="name"
            required
          >
            <UInput
              v-model="state.name"
              autocomplete="name"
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
              autocomplete="tel-national"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Asunto"
            name="subject"
            required
          >
            <USelect
              v-model="state.subject"
              :items="[...CONTACT_SUBJECTS]"
              placeholder="Elige un asunto"
              class="w-full"
            />
          </UFormField>
          <UFormField
            eager-validation
            label="Mensaje"
            name="message"
            required
            class="sm:col-span-2"
          >
            <UTextarea
              v-model="state.message"
              :rows="5"
              class="w-full"
            />
          </UFormField>

          <!-- Campo trampa para bots: oculto a personas y lectores de pantalla -->
          <div
            class="hidden"
            aria-hidden="true"
          >
            <label for="website">No llenar</label>
            <input
              id="website"
              v-model="state.website"
              name="website"
              tabindex="-1"
              autocomplete="off"
            >
          </div>

          <UFormField
            eager-validation
            name="acceptPrivacy"
            class="sm:col-span-2"
          >
            <UCheckbox
              v-model="state.acceptPrivacy"
              label="Acepto que Ranti Store use mis datos solo para responder esta consulta."
            />
          </UFormField>

          <div class="sm:col-span-2">
            <UButton
              type="submit"
              size="lg"
              icon="i-lucide-send"
              label="Enviar mensaje"
              :loading="sending"
            />
          </div>
        </UForm>
      </section>

      <aside class="space-y-4">
        <h2 class="sr-only">
          Otros canales de atención
        </h2>
        <article
          v-for="ch in channels"
          :key="ch.title"
          class="rounded-2xl border border-default bg-card p-5"
        >
          <div class="flex items-center gap-3">
            <span class="size-11 rounded-full bg-primary/10 flex items-center justify-center">
              <UIcon
                :name="ch.icon"
                class="size-5 text-primary"
                aria-hidden="true"
              />
            </span>
            <div>
              <h3 class="font-bold">
                {{ ch.title }}
              </h3>
              <p class="text-sm text-muted">
                {{ ch.text }}
              </p>
            </div>
          </div>
          <UButton
            :to="ch.href"
            :target="ch.href.startsWith('http') ? '_blank' : undefined"
            variant="soft"
            block
            class="mt-4"
            :label="ch.cta"
          />
        </article>

        <article class="rounded-2xl bg-surface p-5 space-y-2 text-sm">
          <h3 class="font-bold text-base">
            Horario de atención
          </h3>
          <p class="text-muted">
            {{ config.businessHours }}
          </p>
          <h3 class="font-bold text-base pt-2">
            Tienda
          </h3>
          <p class="text-muted">
            {{ config.companyAddress }}
          </p>
        </article>

        <NuxtLink
          to="/libro-de-reclamaciones"
          class="flex items-center gap-3 rounded-2xl border border-default bg-card p-5 hover:border-primary/40"
        >
          <UIcon
            name="i-lucide-book-open-text"
            class="size-8 text-primary"
            aria-hidden="true"
          />
          <span>
            <span class="block font-bold">Libro de Reclamaciones</span>
            <span class="block text-sm text-muted">Registra un reclamo o queja</span>
          </span>
        </NuxtLink>
      </aside>
    </div>
  </div>
</template>
