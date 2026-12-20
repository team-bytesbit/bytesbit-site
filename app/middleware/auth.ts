export default defineNuxtRouteMiddleware(async (to) => {
  if (!import.meta.client) return
  const { fetchMe } = useAuth()
  const user = await fetchMe(true)
  if (!user) {
    return navigateTo({
      path: '/login',
      query: { redirect: to.fullPath }
    })
  }
})
