<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Members'
})

const rootRef = ref<HTMLElement | null>(null)
useReveal(rootRef)
</script>

<template>
  <div ref="rootRef" class="max-w-7xl mx-auto px-6 py-24">
    <div
      class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-10 border-b border-white/10"
    >
      <div>
        <div class="flex items-center gap-4 mb-4">
          <div class="w-12 h-[2px] bg-primary" />
          <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
            The Collective
          </span>
        </div>
        <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white">
          MEMBERS<span class="text-primary">.</span>
        </h1>
      </div>
      <div class="font-mono text-xs tracking-widest uppercase text-gray-text">
        {{ team.members.length }} roster slots ·
        {{ team.members.filter((m) => m.status === 'Active').length }} active
      </div>
    </div>

    <div
      data-reveal-group
      class="mt-10 grid grid-cols-1 md:grid-cols-3 border-t border-l border-white/10"
    >
      <article
        v-for="member in team.members"
        :key="member.number"
        data-reveal-item
        class="border-r border-b border-white/10 bg-black p-8 flex flex-col justify-between transition-colors duration-200 hover:bg-surface"
      >
        <div>
          <div class="flex items-center justify-between text-xs font-mono tracking-widest">
            <span class="text-primary">
              #{{ member.number }}<span v-if="member.isLead"> — LEAD</span>
            </span>
            <span
              class="px-2 py-0.5 text-[10px] uppercase border"
              :class="
                member.status === 'Active'
                  ? 'border-white/25 text-white'
                  : 'border-primary/40 text-primary'
              "
            >
              {{ member.status }}
            </span>
          </div>

          <div class="mt-6 text-[11px] font-mono tracking-[0.2em] uppercase text-gray-text">
            {{ member.specialties }}
          </div>
          <h2 class="mt-2 text-2xl font-bold tracking-tight text-white">
            {{ member.handle }}
          </h2>
          <div class="mt-1 text-xs uppercase tracking-widest text-primary">
            {{ member.role }}
          </div>
          <p class="mt-4 text-sm text-gray-text leading-relaxed">
            {{ member.bio }}
          </p>
        </div>

        <div class="mt-8 pt-4 border-t border-white/10 flex flex-wrap gap-2">
          <span
            v-for="skill in member.focus"
            :key="skill"
            class="font-mono text-[10px] uppercase tracking-wider border border-white/15 px-2 py-1 text-white/80"
          >
            {{ skill }}
          </span>
        </div>
      </article>
    </div>

    <!-- Rotating roles -->
    <section class="mt-20">
      <div class="flex items-center gap-4 mb-4">
        <div class="w-10 h-[2px] bg-primary" />
        <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
          Operations
        </span>
      </div>
      <h2 class="text-2xl sm:text-3xl font-bold text-white uppercase tracking-tight">
        Rotating Responsibilities
      </h2>

      <div class="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          v-for="role in team.rotatingRoles"
          :key="role.index"
          class="border border-white/10 bg-surface p-6"
        >
          <div class="font-mono text-xs text-primary tracking-widest">#{{ role.index }}</div>
          <h3 class="mt-3 text-lg font-bold text-white">{{ role.title }}</h3>
          <div class="mt-1 font-mono text-[10px] tracking-[0.2em] text-gray-text">
            {{ role.cycle }}
          </div>
          <p class="mt-3 text-sm text-gray-text leading-relaxed">{{ role.summary }}</p>
        </div>
      </div>
    </section>
  </div>
</template>
