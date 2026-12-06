import type { Tables } from '~~/shared/types/database'

type Role = Tables<'profiles'>['role']

/** Role of the signed-in user (customer, admin or demo_admin). */
export function useStaff() {
  const role = useState<Role | null>('staff-role', () => null)

  async function load() {
    const user = useSupabaseUser()
    if (!user.value) {
      role.value = null
      return null
    }
    const { data } = await useSupabaseClient()
      .from('profiles')
      .select('role')
      .eq('id', user.value.sub)
      .single()
    role.value = data?.role ?? null
    return role.value
  }

  return {
    role,
    load,
    isStaff: computed(() => role.value === 'admin' || role.value === 'demo_admin'),
    isReadOnly: computed(() => role.value === 'demo_admin'),
  }
}
