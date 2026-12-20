<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{
  error: NuxtError
}>()

function handleClear() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div
    class="min-h-screen flex flex-col items-center justify-center bg-black px-6 text-center relative overflow-hidden"
  >
    <div class="absolute inset-0 bg-tactical-grid opacity-40" />
    <div class="relative z-10 max-w-lg">
      <div class="w-16 h-[2px] bg-primary mx-auto mb-6" />
      <div class="font-mono text-7xl md:text-8xl font-bold tracking-tighter text-primary">
        {{ error.statusCode || 404 }}
      </div>
      <h1 class="mt-4 text-xl font-bold tracking-widest uppercase text-white">
        {{ error.statusMessage || 'Route Not Found' }}
      </h1>
      <p class="mt-3 text-sm text-gray-text">
        This path does not exist or requires vault authentication.
      </p>
      <div class="mt-8 flex items-center justify-center gap-3">
        <button
          type="button"
          class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-6 py-3 hover:bg-primary hover:text-black"
          @click="handleClear"
        >
          RETURN HOME
        </button>
        <NuxtLink
          to="/login"
          class="btn-tactical text-xs font-medium tracking-widest border border-white/20 text-white px-6 py-3 hover:border-primary hover:text-primary"
        >
          VAULT LOGIN
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
