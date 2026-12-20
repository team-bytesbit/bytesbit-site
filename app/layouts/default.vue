<script setup lang="ts">
const searchOpen = ref(false)

function onKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchOpen.value = !searchOpen.value
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div
    class="min-h-screen flex flex-col bg-canvas text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-100"
  >
    <SiteHeader @open-search="searchOpen = true" />
    <main class="flex-1">
      <slot />
    </main>
    <SiteFooter />
    <SearchModal v-model:open="searchOpen" />
  </div>
</template>
