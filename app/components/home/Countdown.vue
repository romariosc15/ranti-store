<script setup lang="ts">
// Cuenta regresiva hasta el fin de las ofertas semanales (domingo 23:59, Lima)
const end = weeklyDealsEnd()
const now = ref(Date.now())
const left = computed(() => timeLeft(end, now.value))

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 1000)
})
onBeforeUnmount(() => clearInterval(timer))

const pad = (n: number) => String(n).padStart(2, '0')
const parts = computed(() => [
  { value: pad(left.value.days), unit: 'd', label: 'días' },
  { value: pad(left.value.hours), unit: 'h', label: 'horas' },
  { value: pad(left.value.minutes), unit: 'm', label: 'minutos' },
  { value: pad(left.value.seconds), unit: 's', label: 'segundos' },
])
</script>

<template>
  <!-- Solo en el navegador: el servidor no puede saber la hora exacta del visitante -->
  <ClientOnly>
    <div
      class="flex items-center gap-1"
      role="timer"
      :aria-label="`Termina en ${left.days} días, ${left.hours} horas y ${left.minutes} minutos`"
    >
      <template
        v-for="(part, i) in parts"
        :key="part.unit"
      >
        <span
          class="rounded-md bg-warn px-2 py-1 text-sm font-bold tabular-nums text-neutral-900"
          aria-hidden="true"
        >{{ part.value }}{{ part.unit }}</span>
        <span
          v-if="i < parts.length - 1"
          class="font-bold text-muted"
          aria-hidden="true"
        >:</span>
      </template>
    </div>
  </ClientOnly>
</template>
