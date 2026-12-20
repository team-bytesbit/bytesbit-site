<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Contact'
})
</script>

<template>
  <div class="max-w-5xl mx-auto px-6 py-24">
    <div class="flex items-center gap-4 mb-4">
      <div class="w-12 h-[2px] bg-primary" />
      <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase"> Contact </span>
    </div>
    <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white">
      GET IN TOUCH<span class="text-primary">.</span>
    </h1>
    <p class="mt-5 max-w-2xl text-base text-gray-text leading-relaxed">
      Interested in teaming up for a competition, collaborating on cybersecurity research, or
      joining the 3rd core roster slot? Reach out through any channel below.
    </p>

    <div class="mt-12 grid grid-cols-1 md:grid-cols-3 border-t border-l border-white/10">
      <a
        :href="`mailto:${team.email}`"
        class="group border-r border-b border-white/10 bg-surface p-8 transition-colors hover:bg-gray"
      >
        <div class="font-mono text-xs text-primary tracking-widest">01</div>
        <div class="mt-5 text-xs tracking-[0.2em] uppercase text-gray-text">Email</div>
        <div class="mt-2 font-mono text-sm text-white group-hover:text-primary break-all">
          {{ team.email }}
        </div>
      </a>

      <a
        :href="team.githubOrg"
        target="_blank"
        rel="noopener noreferrer"
        class="group border-r border-b border-white/10 bg-surface p-8 transition-colors hover:bg-gray"
      >
        <div class="font-mono text-xs text-primary tracking-widest">02</div>
        <div class="mt-5 text-xs tracking-[0.2em] uppercase text-gray-text">GitHub</div>
        <div class="mt-2 font-mono text-sm text-white group-hover:text-primary">
          team-bytesbit ↗
        </div>
      </a>

      <a
        :href="team.ctftimeUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="group border-r border-b border-white/10 bg-surface p-8 transition-colors hover:bg-gray"
      >
        <div class="font-mono text-xs text-primary tracking-widest">03</div>
        <div class="mt-5 text-xs tracking-[0.2em] uppercase text-gray-text">CTFtime</div>
        <div class="mt-2 font-mono text-sm text-white group-hover:text-primary">
          Team #{{ team.ctftimeId }} ↗
        </div>
      </a>
    </div>
  </div>
</template>
