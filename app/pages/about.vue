<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'About'
})

const rootRef = ref<HTMLElement | null>(null)
useReveal(rootRef)
</script>

<template>
  <div ref="rootRef" class="relative min-h-[calc(100vh-4rem)] border-b border-white/10">
    <div class="max-w-7xl mx-auto px-6 py-24">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
        <div data-reveal-hero>
          <div class="flex items-center gap-4 mb-6">
            <div class="w-12 h-[2px] bg-primary" />
            <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
              About Us
            </span>
          </div>
          <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight">
            WE ARE <span class="text-primary">BIT BYTES</span>
          </h1>
          <p class="mt-6 text-base text-gray-text leading-relaxed">
            A Bangladesh Capture The Flag team ({{ team.country }} · CTFtime #{{ team.ctftimeId }})
            built by developers committed to learning offensive and defensive security
            systematically — one challenge at a time.
          </p>
          <p class="mt-4 font-bn text-base text-white/75 leading-relaxed">
            {{ team.taglineBn }}
          </p>

          <div class="mt-10 flex flex-wrap gap-3">
            <NuxtLink
              to="/members"
              class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-6 py-3 hover:bg-primary hover:text-black"
            >
              MEET MEMBERS
            </NuxtLink>
            <NuxtLink
              to="/stats"
              class="btn-tactical text-xs font-medium tracking-widest border border-white/20 text-white px-6 py-3 hover:border-primary hover:text-primary"
            >
              CTF STATS
            </NuxtLink>
          </div>
        </div>

        <div data-reveal-hero class="border border-white/10 bg-surface p-8 space-y-6">
          <div class="grid grid-cols-2 gap-6 pb-6 border-b border-white/10">
            <div>
              <div class="font-mono text-3xl font-bold text-primary">
                {{ team.members.filter((m) => m.status === 'Active').length }}
              </div>
              <div class="mt-1 text-[11px] tracking-[0.2em] uppercase text-gray-text">
                Active Members
              </div>
            </div>
            <div>
              <div class="font-mono text-3xl font-bold text-white">{{ team.country }}</div>
              <div class="mt-1 text-[11px] tracking-[0.2em] uppercase text-gray-text">
                Region (UTC+6)
              </div>
            </div>
          </div>

          <div>
            <div class="text-xs font-mono tracking-[0.2em] uppercase text-primary mb-2">
              // ETHICS & LEGAL
            </div>
            <p class="text-sm text-gray-text leading-relaxed">
              Every tool, technique, and research note produced by {{ team.name }} is strictly
              restricted to <strong class="text-white">authorized CTF competitions</strong>, legal
              labs, and responsible security disclosure. Unauthorized testing against external
              systems is strictly prohibited.
            </p>
          </div>

          <div class="pt-4 border-t border-white/10">
            <div class="text-xs font-mono tracking-[0.2em] uppercase text-white/70 mb-2">
              // PRIVATE KNOWLEDGE VAULT
            </div>
            <p class="text-sm text-gray-text leading-relaxed">
              Our internal Obsidian guides, checklists, and working notes are stored privately in
              Cloudflare D1 and R2 behind authenticated sessions. Nothing private is exposed
              publicly.
            </p>
          </div>

          <div class="pt-4 border-t border-white/10 flex items-center gap-4">
            <img
              src="/images/mascot.jpg"
              alt="BYTE-0 Mascot"
              width="56"
              height="56"
              class="h-14 w-14 border border-white/15 object-cover shrink-0"
            />
            <div>
              <div class="font-mono text-xs text-primary tracking-widest uppercase">
                Mascot: BYTE-0
              </div>
              <div class="text-xs text-gray-text">
                Signal Crimson (#FF1E27) · Bone (#F5F5F4) · Wine (#4B1D21)
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
