<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Stats'
})

interface StatsPayload {
  ok: boolean
  team?: {
    id: number
    name: string
    alias: string
    country: string
    academic: boolean
    url: string
    rating: Record<
      string,
      { country_place?: number; rating_points?: number; rating_place?: number }
    >
  }
}

const { data, pending, error } = await useFetch<StatsPayload>('/api/ctftime/team', {
  server: false
})

const currentYear = String(new Date().getFullYear())
const currentRating = computed(() => data.value?.team?.rating?.[currentYear] || null)
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-24">
    <div
      class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 pb-10 border-b border-white/10"
    >
      <div>
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-[2px] bg-primary" />
          <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
            Achievements
          </span>
        </div>
        <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white">
          CTF STATS<span class="text-primary">.</span>
        </h1>
      </div>

      <a
        :href="team.ctftimeUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-5 py-3 hover:bg-primary hover:text-black"
      >
        VIEW ON CTFTIME ↗
      </a>
    </div>

    <div class="mt-10 grid grid-cols-1 md:grid-cols-3 border-t border-l border-white/10">
      <div class="border-r border-b border-white/10 bg-surface p-8">
        <div class="text-[11px] font-mono tracking-[0.2em] uppercase text-gray-text">
          Overall Rating Points ({{ currentYear }})
        </div>
        <div class="mt-4 font-mono tabular-nums text-4xl font-bold text-primary">
          {{
            pending
              ? '…'
              : error || typeof currentRating?.rating_points !== 'number'
                ? '—'
                : currentRating.rating_points.toFixed(3)
          }}
        </div>
        <div class="mt-2 text-xs font-mono text-gray-text uppercase">
          {{
            pending
              ? 'FETCHING…'
              : error
                ? 'API UNAVAILABLE'
                : typeof currentRating?.rating_points === 'number'
                  ? 'PTS'
                  : 'NO SCORE RECORDED YET'
          }}
        </div>
      </div>

      <div class="border-r border-b border-white/10 bg-surface p-8">
        <div class="text-[11px] font-mono tracking-[0.2em] uppercase text-gray-text">Region</div>
        <div class="mt-4 font-mono text-4xl font-bold text-white">
          {{ team.country }}
        </div>
        <div class="mt-2 text-xs font-mono text-gray-text uppercase">
          {{ team.countryName }}
        </div>
      </div>

      <div class="border-r border-b border-white/10 bg-surface p-8">
        <div class="text-[11px] font-mono tracking-[0.2em] uppercase text-gray-text">
          CTFtime Team ID
        </div>
        <div class="mt-4 font-mono text-4xl font-bold text-white">#{{ team.ctftimeId }}</div>
        <div class="mt-2 text-xs font-mono text-gray-text uppercase">Alias: {{ team.alias }}</div>
      </div>
    </div>

    <div class="mt-10 border border-white/10 bg-black p-8">
      <div class="text-xs font-mono tracking-[0.2em] uppercase text-primary mb-2">
        // COMPETITION RECORD ({{ currentYear }})
      </div>
      <p v-if="error" class="text-sm text-gray-text">
        Unable to reach CTFtime live API right now. Visit
        <a
          :href="team.ctftimeUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="text-primary underline"
        >
          ctftime.org/team/{{ team.ctftimeId }}
        </a>
        directly for live updates.
      </p>
      <p v-else class="text-sm text-gray-text leading-relaxed">
        No verified scored CTF events are recorded yet for {{ currentYear }}. As
        {{ team.name }} submits official finishes and earns rating points, standings will be tracked
        here honestly — never padded with placeholder ranks.
      </p>
    </div>
  </div>
</template>
