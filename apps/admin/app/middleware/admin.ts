export default defineNuxtRouteMiddleware(async () => {
  const { fetchAdmin } = useAdminAuth()
  const admin = await fetchAdmin()
  if (!admin) {
    return navigateTo('/login')
  }
})
