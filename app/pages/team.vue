<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Team'
})
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6">
    <div class="max-w-2xl">
      <div class="font-mono text-xs uppercase tracking-wider text-cyan-400">
        CTFtime #{{ team.ctftimeId }} · {{ team.countryName }}
      </div>
      <h1 class="mt-2 text-3xl font-bold text-white sm:text-4xl">{{ team.name }} Roster</h1>
      <p class="mt-3 text-slate-300">
        A small, focused Bangladesh CTF team practicing systematically and building toward Bug
        Bounty and real-world security.
      </p>
    </div>

    <div class="mt-10 grid gap-5 md:grid-cols-3">
      <div
        v-for="member in team.members"
        :key="member.handle"
        class="rounded-xl border bg-surface p-6"
        :class="member.status === 'Active' ? 'border-border' : 'border-dashed border-slate-700/80'"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-lg font-bold text-white">{{ member.handle }}</span>
          <span
            class="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
            :class="
              member.status === 'Active'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 border border-amber-500/25'
            "
          >
            {{ member.status }}
          </span>
        </div>

        <div class="mt-1 text-sm font-medium text-cyan-300">{{ member.role }}</div>
        <p class="mt-3 text-sm text-slate-400">{{ member.bio }}</p>

        <div class="mt-4 flex flex-wrap gap-1.5">
          <span
            v-for="skill in member.focus"
            :key="skill"
            class="rounded border border-border bg-canvas px-2 py-0.5 font-mono text-[11px] text-slate-300"
          >
            {{ skill }}
          </span>
        </div>
      </div>
    </div>

    <section class="mt-14">
      <h2 class="text-2xl font-bold text-white">Rotating Responsibilities</h2>
      <p class="mt-1 text-sm text-slate-400">
        Roles rotate every 3 months so every member learns coordination, documentation, and tooling.
      </p>

      <div class="mt-6 grid gap-4 md:grid-cols-3">
        <div
          v-for="role in team.rotatingRoles"
          :key="role.title"
          class="rounded-xl border border-border bg-surface/70 p-5"
        >
          <div class="font-semibold text-white">{{ role.title }}</div>
          <div class="mt-0.5 font-mono text-[11px] text-cyan-400">{{ role.cycle }}</div>
          <p class="mt-2 text-sm text-slate-400">{{ role.summary }}</p>
        </div>
      </div>
    </section>

    <div class="mt-12 flex flex-wrap gap-3">
      <a
        :href="team.ctftimeUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
      >
        View on CTFtime ↗
      </a>
      <NuxtLink
        to="/guide/02-team/roles-and-workflow"
        class="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-medium text-white hover:border-cyan-500/40"
      >
        Read Roles & Workflow →
      </NuxtLink>
    </div>
  </div>
</template>
