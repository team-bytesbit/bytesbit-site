<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Writeups',
  meta: [
    {
      name: 'description',
      content: 'Public post-CTF writeups published by Bit Bytes after competitions conclude.'
    }
  ]
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-24">
    <div class="pb-10 border-b border-white/10">
      <div class="flex items-center gap-4 mb-4">
        <div class="w-12 h-[2px] bg-primary" />
        <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
          Post-CTF Disclosure
        </span>
      </div>
      <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white">
        WRITEUPS<span class="text-primary">.</span>
      </h1>
      <p class="mt-4 max-w-2xl text-sm text-gray-text leading-relaxed">
        Public writeups are published here strictly after each competition concludes and the team
        approves disclosure. Active challenge notes remain locked inside the private vault.
      </p>
    </div>

    <div class="mt-12 border border-dashed border-white/20 bg-surface p-12 text-center">
      <div class="font-mono text-xs tracking-[0.3em] text-primary uppercase">// ARCHIVE EMPTY</div>
      <h2 class="mt-4 text-2xl font-bold text-white">No Public Writeups Published Yet</h2>
      <p class="mt-3 max-w-xl mx-auto text-sm text-gray-text leading-relaxed">
        As Bit Bytes completes rated CTFs, approved public writeups with category, difficulty,
        solution walkthroughs, and lessons learned will appear here.
      </p>
      <div class="mt-8 flex flex-wrap justify-center gap-4">
        <NuxtLink
          to="/resources"
          class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-6 py-3 hover:bg-primary hover:text-black"
        >
          BROWSE RESOURCES
        </NuxtLink>
        <a
          :href="team.githubOrg"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-tactical text-xs font-medium tracking-widest border border-white/20 text-white px-6 py-3 hover:border-primary hover:text-primary"
        >
          GITHUB ORG ↗
        </a>
      </div>
    </div>
  </div>
</template>
