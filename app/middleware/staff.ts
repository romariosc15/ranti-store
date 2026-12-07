// Guards the admin panel: admin and demo_admin only. (Real security lives in
// the database RLS policies; this only avoids rendering empty screens.)
export default defineNuxtRouteMiddleware(async () => {
  // Session too old or idle (e.g. the laptop slept with the panel open)
  const expired = adminSessionEnd(useSupabaseUser().value)
  if (expired) return endAdminSession(useSupabaseClient(), expired)

  const { load } = useStaff()
  const role = await load()
  if (role !== 'admin' && role !== 'demo_admin') {
    return navigateTo('/')
  }
})
