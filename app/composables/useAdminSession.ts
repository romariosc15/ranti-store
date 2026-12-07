import {
  ADMIN_IDLE_WARNING_MS,
  idleRemaining,
  sessionEnd,
  signedInAtFromClaims,
  type SessionEnd,
} from '~~/shared/utils/session'

const STORAGE_KEY = 'ranti-admin-activity'

interface StoredActivity {
  sessionId: string
  at: number
}

function sessionIdOf(claims: unknown): string {
  const c = claims as { session_id?: string, sub?: string } | null
  return c?.session_id ?? c?.sub ?? ''
}

/**
 * Last activity of the current session, shared by every open tab
 * (localStorage). A new session (different session_id) starts from now, so a
 * stale value from an earlier login never signs the user out.
 */
function readActivity(sessionId: string): number {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as StoredActivity | null
    if (stored?.sessionId === sessionId && typeof stored.at === 'number') return stored.at
  }
  catch {
    // Corrupt value: start again
  }
  return writeActivity(sessionId)
}

function writeActivity(sessionId: string, at = Date.now()): number {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId, at } satisfies StoredActivity))
  }
  catch {
    // Private mode without storage: the limits still work in this tab
  }
  return at
}

/** Checks the limits right now for the signed-in user's JWT claims. */
export function adminSessionEnd(claims: unknown): SessionEnd | null {
  if (import.meta.server || !claims) return null
  return sessionEnd({
    now: Date.now(),
    lastActivity: readActivity(sessionIdOf(claims)),
    signedInAt: signedInAtFromClaims(claims),
  })
}

export async function endAdminSession(client: { auth: { signOut: () => Promise<unknown> } }, reason: SessionEnd) {
  // The stored activity is kept: removing it would let a navigation already
  // in progress treat the session as freshly active. A new login has another
  // session_id, so it starts from scratch anyway.
  await client.auth.signOut()
  // Returned so route middleware can use it as its redirect
  return navigateTo({ path: '/login', query: { sesion: reason === 'idle' ? 'inactiva' : 'expirada' } })
}

/**
 * Signs the admin out after a period without activity or once the session is
 * too old, and warns shortly before the idle limit.
 */
export function useAdminSessionGuard() {
  const toast = useToast()
  const client = useSupabaseClient()
  const nuxtApp = useNuxtApp()
  const user = useSupabaseUser()
  const sessionId = computed(() => sessionIdOf(user.value))

  let lastWrite = 0
  let warned = false
  let timer: ReturnType<typeof setInterval> | undefined

  function markActive() {
    const now = Date.now()
    if (now - lastWrite < 15_000 || !sessionId.value) return
    // Back after the limit (e.g. the laptop slept): the first click must not
    // extend an already expired session
    if (idleRemaining(now, readActivity(sessionId.value)) === 0) {
      check()
      return
    }
    lastWrite = now
    writeActivity(sessionId.value, now)
    if (warned) {
      warned = false
      toast.remove('admin-idle')
    }
  }

  function keepAlive() {
    lastWrite = 0
    markActive()
  }

  async function check() {
    if (!user.value) return
    const reason = adminSessionEnd(user.value)
    if (reason) {
      stop()
      toast.remove('admin-idle')
      await nuxtApp.runWithContext(() => endAdminSession(client, reason))
      return
    }
    const left = idleRemaining(Date.now(), readActivity(sessionId.value))
    if (left <= ADMIN_IDLE_WARNING_MS && !warned) {
      warned = true
      toast.add({
        id: 'admin-idle',
        title: 'Tu sesión está por cerrarse',
        description: 'Por seguridad cerramos el panel tras 30 minutos sin actividad.',
        color: 'warning',
        icon: 'i-lucide-timer',
        duration: 0,
        actions: [{ label: 'Seguir conectado', onClick: keepAlive }],
      })
    }
  }

  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

  function onVisibility() {
    // Coming back after sleep or another tab: check before anything else
    if (document.visibilityState === 'visible') check()
  }

  function stop() {
    clearInterval(timer)
    events.forEach(e => window.removeEventListener(e, markActive))
    document.removeEventListener('visibilitychange', onVisibility)
  }

  onMounted(() => {
    events.forEach(e => window.addEventListener(e, markActive, { passive: true }))
    document.addEventListener('visibilitychange', onVisibility)
    timer = setInterval(check, 30_000)
    check()
  })
  onBeforeUnmount(stop)
}
