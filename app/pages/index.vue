<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'Home'
})

const rootRef = ref<HTMLElement | null>(null)
useReveal(rootRef)

const sections = [
  {
    index: '01',
    label: 'ABOUT US',
    title: 'Mission & Discipline',
    desc: 'Bangladesh-based CTF squad focused on structured learning, ethical research, and real-world security.',
    to: '/about'
  },
  {
    index: '02',
    label: 'THE COLLECTIVE',
    title: `${team.members.filter((m) => m.status === 'Active').length} Active Operators`,
    desc: 'Rotating Captain, Scribe, and Infra responsibilities across our core 3-slot roster.',
    to: '/members'
  },
  {
    index: '03',
    label: 'ACHIEVEMENTS',
    title: 'Live CTFtime Stats',
    desc: `Connected to CTFtime team #${team.ctftimeId} via our Hono.js edge API.`,
    to: '/stats'
  },
  {
    index: '04',
    label: 'PRIVATE VAULT',
    title: 'Encrypted Team Docs',
    desc: 'Internal Obsidian notes, roadmaps, and writeup drafts gated behind D1 + R2 + KV authentication.',
    to: '/vault'
  }
]
</script>

<template>
  <div ref="rootRef">
    <!-- Full-screen tactical Hackratic-inspired Hero + Three.js Lattice -->
    <section
      class="relative min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-6 overflow-hidden"
    >
      <div class="absolute inset-0 bg-tactical-grid opacity-75" />
      <ClientOnly>
        <HeroScene />
      </ClientOnly>
      <div class="absolute inset-0 pointer-events-none bg-crt-scanlines" />

      <!-- 4 corner bracket accents -->
      <div
        class="hidden sm:block absolute top-10 left-8 w-16 h-16 border-l-2 border-t-2 border-primary opacity-40"
      />
      <div
        class="hidden sm:block absolute top-10 right-8 w-16 h-16 border-r-2 border-t-2 border-primary opacity-40"
      />
      <div
        class="hidden sm:block absolute bottom-10 left-8 w-16 h-16 border-l-2 border-b-2 border-primary opacity-40"
      />
      <div
        class="hidden sm:block absolute bottom-10 right-8 w-16 h-16 border-r-2 border-b-2 border-primary opacity-40"
      />

      <div class="relative z-10 text-center max-w-5xl">
        <div data-reveal-hero class="w-24 h-[2px] bg-primary mx-auto mb-8" />

        <div data-reveal-hero class="relative inline-block">
          <h1
            translate="no"
            class="text-6xl sm:text-8xl lg:text-[9.5rem] font-bold tracking-tighter leading-none text-primary select-none"
          >
            BIT BYTES
          </h1>
          <span
            aria-hidden="true"
            class="glitch-layer pointer-events-none absolute inset-0 text-6xl sm:text-8xl lg:text-[9.5rem] font-bold tracking-tighter leading-none text-white opacity-0"
            style="clip-path: inset(18% 0 46% 0)"
          >
            BIT BYTES
          </span>
          <span
            aria-hidden="true"
            class="glitch-layer pointer-events-none absolute inset-0 text-6xl sm:text-8xl lg:text-[9.5rem] font-bold tracking-tighter leading-none text-primary opacity-0"
            style="clip-path: inset(62% 0 12% 0)"
          >
            BIT BYTES
          </span>
        </div>

        <p
          data-reveal-hero
          class="mt-6 text-base sm:text-xl text-gray-text tracking-[0.3em] uppercase"
        >
          Capture The Flag Team
        </p>

        <div
          data-reveal-hero
          class="mt-10 flex items-center justify-center gap-4 text-xs sm:text-sm text-gray-text"
        >
          <span class="w-8 h-[1px] bg-gray-text" />
          <span class="tracking-[0.2em] uppercase">{{ team.tagline }}</span>
          <span class="w-8 h-[1px] bg-gray-text" />
        </div>

        <div data-reveal-hero class="mt-12 flex flex-wrap items-center justify-center gap-4">
          <NuxtLink
            to="/members"
            class="btn-tactical text-xs font-medium tracking-widest border border-primary bg-primary text-black px-7 py-3.5 hover:bg-transparent hover:text-primary"
          >
            VIEW MEMBERS
          </NuxtLink>
          <NuxtLink
            to="/vault"
            class="btn-tactical text-xs font-medium tracking-widest border border-white/25 bg-black/50 backdrop-blur-sm text-white px-7 py-3.5 hover:border-primary hover:text-primary"
          >
            PRIVATE VAULT [LOCKED]
          </NuxtLink>
        </div>
      </div>

      <div
        class="absolute bottom-8 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2"
      >
        <span class="text-[10px] tracking-[0.3em] text-gray-text uppercase">Explore</span>
        <div class="w-[1px] h-8 bg-primary" />
      </div>
    </section>

    <!-- Multi-page navigation directory -->
    <section data-reveal-group class="border-t border-white/10 py-24 px-6 bg-black">
      <div class="max-w-7xl mx-auto">
        <div data-reveal-item class="flex items-center gap-4 mb-4">
          <div class="w-12 h-[2px] bg-primary" />
          <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
            Directory
          </span>
        </div>
        <h2 data-reveal-item class="text-3xl sm:text-5xl font-bold tracking-tight text-white">
          EXPLORE BIT BYTES
        </h2>

        <div
          class="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-white/10"
        >
          <NuxtLink
            v-for="item in sections"
            :key="item.index"
            data-reveal-item
            :to="item.to"
            class="group relative border-r border-b border-white/10 bg-black p-8 transition-colors duration-200 hover:bg-surface"
          >
            <div class="flex items-center justify-between">
              <span class="font-mono text-xs text-primary tracking-widest">#{{ item.index }}</span>
              <span class="text-xs text-gray-text group-hover:text-primary transition-colors">
                →
              </span>
            </div>
            <div class="mt-6 text-[10px] tracking-[0.25em] text-gray-text uppercase">
              {{ item.label }}
            </div>
            <h3
              class="mt-2 text-xl font-bold text-white group-hover:text-primary transition-colors"
            >
              {{ item.title }}
            </h3>
            <p class="mt-3 text-sm text-gray-text leading-relaxed">
              {{ item.desc }}
            </p>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Brand Identity & Mascot Spotlight -->
    <section data-reveal-group class="border-t border-white/10 py-24 px-6 bg-surface/50">
      <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div data-reveal-item class="flex items-center gap-6">
          <div class="border border-white/15 bg-wine p-3 shrink-0">
            <img
              src="/images/mascot.jpg"
              alt="BYTE-0 — Bit Bytes Mascot"
              width="208"
              height="208"
              loading="lazy"
              class="h-44 w-44 sm:h-52 sm:w-52 object-cover"
            />
          </div>
          <div class="hidden sm:flex flex-col gap-3">
            <div class="border border-white/15 bg-black p-3">
              <img
                src="/logo.svg"
                alt="Bit Bytes Geometric Mark"
                width="64"
                height="64"
                class="h-14 w-14"
              />
            </div>
            <div class="space-y-1.5 font-mono text-[10px] tracking-widest text-gray-text">
              <div class="flex items-center gap-2">
                <span class="inline-block h-3 w-3 bg-primary" />
                <span>#FF1E27</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="inline-block h-3 w-3 bg-foreground" />
                <span>#F5F5F4</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="inline-block h-3 w-3 bg-wine border border-white/20" />
                <span>#4B1D21</span>
              </div>
            </div>
          </div>
        </div>

        <div data-reveal-item>
          <div class="flex items-center gap-4 mb-4">
            <div class="w-12 h-[2px] bg-primary" />
            <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
              Identity · IP
            </span>
          </div>
          <h2 class="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            MEET <span class="text-primary">BYTE-0</span>
          </h2>
          <p class="mt-4 text-sm text-gray-text leading-relaxed max-w-lg">
            Our minimal three-color squad mascot built for clarity down to 32×32px — paired with the
            dual-bit <strong class="text-white">BB</strong> monogram,
            <strong class="text-white">Space Grotesk</strong> display type, and
            <strong class="text-white">Signal Crimson</strong> palette.
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <a
              href="/logo-wordmark.svg"
              target="_blank"
              class="btn-tactical text-xs font-medium tracking-widest border border-white/20 text-white px-4 py-2.5 hover:border-primary hover:text-primary"
            >
              WORDMARK SVG
            </a>
            <a
              href="/logo.svg"
              target="_blank"
              class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-4 py-2.5 hover:bg-primary hover:text-black"
            >
              LOGO MARK SVG
            </a>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
