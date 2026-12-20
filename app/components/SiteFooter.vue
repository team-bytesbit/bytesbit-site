<script setup lang="ts">
import team from '~~/shared/data/team.json'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-border bg-surface/60">
    <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div class="flex items-center gap-2 font-semibold text-white">
            <span>{{ team.name }}</span>
            <span
              class="rounded border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300"
            >
              {{ team.country }}
            </span>
          </div>
          <p class="mt-1 text-sm text-slate-400">
            {{ team.tagline }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-4 text-sm text-slate-400">
          <a
            :href="team.ctftimeUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="transition hover:text-cyan-300"
          >
            CTFtime #{{ team.ctftimeId }}
          </a>
          <a
            :href="team.githubOrg"
            target="_blank"
            rel="noopener noreferrer"
            class="transition hover:text-cyan-300"
          >
            GitHub
          </a>
          <NuxtLink to="/guide" class="transition hover:text-cyan-300">CTF Guide</NuxtLink>
          <NuxtLink to="/about" class="transition hover:text-cyan-300">Ethics & Legal</NuxtLink>
        </div>
      </div>

      <div
        class="mt-6 flex flex-col gap-2 border-t border-border/70 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"
      >
        <p>
          © {{ year }} {{ team.name }} ({{ team.domain }}). For educational & authorized CTF use
          only.
        </p>
        <p class="font-mono">Timezone: {{ team.timezone }}</p>
      </div>
    </div>
  </footer>
</template>
