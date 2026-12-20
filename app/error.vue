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
  <div class="min-h-screen flex flex-col items-center justify-center bg-canvas px-4 text-center">
    <div class="font-mono text-6xl font-extrabold text-cyan-400">
      {{ error.statusCode || 404 }}
    </div>
    <h1 class="mt-4 text-2xl font-bold text-white">
      {{ error.statusMessage || 'Page not found' }}
    </h1>
    <p class="mt-2 max-w-md text-sm text-slate-400">
      The requested route could not be found on bytesbit.tech.
    </p>
    <button
      type="button"
      class="mt-6 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
      @click="handleClear"
    >
      Back to Home
    </button>
  </div>
</template>
