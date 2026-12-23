<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Events'
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-24">
    <div class="pb-10 border-b border-white/10">
      <div class="flex items-center gap-4 mb-4">
        <div class="w-12 h-[2px] bg-primary" />
        <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
          Competitions & Writeups
        </span>
      </div>
      <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white">
        EVENTS<span class="text-primary">.</span>
      </h1>
    </div>

    <div class="mt-12 border border-dashed border-white/20 bg-surface p-12 text-center">
      <div class="font-mono text-xs tracking-[0.3em] text-primary uppercase">// ARCHIVE READY</div>
      <h2 class="mt-4 text-2xl font-bold text-white">No Completed Event Reports Published Yet</h2>
      <p class="mt-3 max-w-xl mx-auto text-sm text-gray-text leading-relaxed">
        Public competition results and post-event writeups will be published here strictly after
        each CTF concludes. Internal notes and live challenge workspaces remain locked inside the
        private vault.
      </p>
      <div class="mt-8 flex flex-wrap justify-center gap-4">
        <a
          :href="team.ctftimeUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-6 py-3 hover:bg-primary hover:text-black"
        >
          CTFTIME PROFILE ↗
        </a>
        <NuxtLink
          to="/vault"
          class="btn-tactical text-xs font-medium tracking-widest border border-white/20 text-white px-6 py-3 hover:border-primary hover:text-primary"
        >
          OPEN PRIVATE VAULT
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
