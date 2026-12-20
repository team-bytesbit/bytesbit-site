<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Writeups'
})
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-12 sm:px-6">
    <div class="font-mono text-xs uppercase tracking-wider text-cyan-400">Post-CTF Archive</div>
    <h1 class="mt-2 text-3xl font-bold text-white sm:text-4xl">Writeups</h1>
    <p class="mt-3 text-slate-300">
      Public writeups are published here strictly <strong>after</strong> each competition ends,
      following our documentation ethics and template.
    </p>

    <div
      class="mt-10 rounded-2xl border border-dashed border-border bg-surface/60 p-10 text-center"
    >
      <div class="font-mono text-sm text-cyan-300">// coming_soon</div>
      <h2 class="mt-2 text-xl font-bold text-white">No public writeups published yet</h2>
      <p class="mx-auto mt-2 max-w-xl text-sm text-slate-400">
        As Bit Bytes competes in live CTFs, solved challenges following
        <code class="text-cyan-300">Writeup-Template.md</code> will automatically appear here from
        <code class="text-cyan-300">team-bytesbit/ctf-writeups</code>.
      </p>
      <div class="mt-6 flex flex-wrap justify-center gap-3">
        <NuxtLink
          to="/guide/10-templates/writeup-template"
          class="rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-500/20"
        >
          View Writeup Template
        </NuxtLink>
        <a
          :href="team.githubOrg"
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-lg border border-border bg-canvas px-4 py-2 text-sm font-medium text-slate-200 hover:border-cyan-500/40"
        >
          GitHub Organization ↗
        </a>
      </div>
    </div>
  </div>
</template>
