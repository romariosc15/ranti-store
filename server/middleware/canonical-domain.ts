// Redirige con un 301 cualquier dirección alternativa del sitio (*.workers.dev
// o un subdominio anterior) al dominio oficial (NUXT_PUBLIC_SITE_URL): los
// enlaces antiguos siguen funcionando y Google indexa una sola versión.
// En desarrollo (localhost) no hace nada.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

export default defineEventHandler((event) => {
  const siteUrl = useRuntimeConfig(event).public.siteUrl as string | undefined
  if (!siteUrl) return

  const host = getRequestHost(event, { xForwardedHost: true })
  const hostname = host.replace(/:\d+$/, '')
  if (LOCAL_HOSTS.includes(hostname)) return

  const target = new URL(siteUrl)
  if (target.host === host) return

  const { pathname, search } = getRequestURL(event)
  return sendRedirect(event, `${target.origin}${pathname}${search}`, 301)
})
