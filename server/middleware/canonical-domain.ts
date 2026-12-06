// Redirects any alternative address of the site (*.workers.dev or a previous
// subdomain) to the official domain (NUXT_PUBLIC_SITE_URL) with a 301: old
// links keep working and Google indexes a single version.
// Does nothing in development (localhost).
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
