// Guards the admin panel: admin and demo_admin only. (Real security lives in
// the database RLS policies; this only avoids rendering empty screens.)
export default defineNuxtRouteMiddleware(async () => {
  const { load } = useStaff()
  const role = await load()
  if (role !== 'admin' && role !== 'demo_admin') {
    return navigateTo('/')
  }
})
