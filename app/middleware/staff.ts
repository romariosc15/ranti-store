// Protege el panel: solo admin y demo_admin. (La seguridad real está en las
// políticas RLS de la base de datos; esto solo evita mostrar pantallas vacías.)
export default defineNuxtRouteMiddleware(async () => {
  const { load } = useStaff()
  const role = await load()
  if (role !== 'admin' && role !== 'demo_admin') {
    return navigateTo('/')
  }
})
