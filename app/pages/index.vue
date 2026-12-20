<script setup lang="ts">
import team from '~~/shared/data/team.json'
import guideIndex from '~~/shared/data/generated/guide-index.json'

useHead({
  title: 'Home'
})

const coreTracks = [
  {
    name: 'Web Exploitation',
    tag: 'WEB',
    desc: 'SQLi, XSS, SSRF, Auth bypass, SSTI, JWT, IDOR & source review.',
    to: '/guide/05-core-topics/web'
  },
  {
    name: 'Cryptography',
    tag: 'CRYPTO',
    desc: 'Classical ciphers, XOR, RSA attacks, AES modes & hash weaknesses.',
    to: '/guide/05-core-topics/crypto'
  },
  {
    name: 'Forensics & Stego',
    tag: 'DFIR',
    desc: 'PCAP analysis, Wireshark, memory dumps, metadata & steganography.',
    to: '/guide/05-core-topics/forensics'
  },
  {
    name: 'Reverse Engineering',
    tag: 'REV',
    desc: 'C & Assembly basics, Ghidra, dynamic analysis & crackmes.',
    to: '/guide/05-core-topics/reverse-engineering'
  },
  {
    name: 'Binary Exploitation',
    tag: 'PWN',
    desc: 'Stack overflows, ret2win, ROP chains, pwntools & mitigations.',
    to: '/guide/05-core-topics/pwn'
  },
  {
    name: 'OSINT & Misc',
    tag: 'OSINT',
    desc: 'Open-source intelligence, recon, encoding, PPC & creative puzzles.',
    to: '/guide/05-core-topics/osint'
  }
]
</script>

<template>
  <div>
    <!-- Hero -->
    <section class="relative overflow-hidden border-b border-border bg-cyber-grid">
      <div
        class="pointer-events-none absolute inset-0 bg-gradient-to-b from-cyan-500/5 via-transparent to-canvas"
      />
      <div class="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <div class="max-w-3xl">
          <div
            class="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-300"
          >
            <span class="h-2 w-2 rounded-full bg-emerald-400" />
            <span>CTFtime #{{ team.ctftimeId }} · {{ team.countryName }}</span>
          </div>

          <h1 class="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            {{ team.name }}
            <span
              class="block text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-400"
            >
              Capture The Flag Team
            </span>
          </h1>

          <p class="mt-5 text-lg text-slate-300 sm:text-xl">
            {{ team.tagline }}
          </p>
          <p class="mt-2 font-bn text-base text-slate-400">
            {{ team.taglineBn }}
          </p>

          <div class="mt-8 flex flex-wrap gap-3">
            <NuxtLink
              to="/guide"
              class="rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Explore CTF Guide (Bangla) →
            </NuxtLink>
            <NuxtLink
              to="/team"
              class="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-white transition hover:border-cyan-500/40"
            >
              Meet the Team
            </NuxtLink>
            <a
              :href="team.ctftimeUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="rounded-lg border border-border bg-canvas/80 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:text-cyan-300"
            >
              CTFtime Profile ↗
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- Stats strip -->
    <section class="border-b border-border bg-surface/50">
      <div class="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
        <div>
          <div class="font-mono text-2xl font-bold text-white">{{ guideIndex.totalFiles }}</div>
          <div class="text-xs uppercase tracking-wider text-slate-400">Bangla Guide Notes</div>
        </div>
        <div>
          <div class="font-mono text-2xl font-bold text-cyan-300">
            {{ guideIndex.totalWikiLinks }}
          </div>
          <div class="text-xs uppercase tracking-wider text-slate-400">Linked Concepts</div>
        </div>
        <div>
          <div class="font-mono text-2xl font-bold text-emerald-400">
            {{ team.members.filter((m) => m.status === 'Active').length }} / 3
          </div>
          <div class="text-xs uppercase tracking-wider text-slate-400">Core Roster Active</div>
        </div>
        <div>
          <div class="font-mono text-2xl font-bold text-white">BDT</div>
          <div class="text-xs uppercase tracking-wider text-slate-400">UTC+6 · Bangladesh</div>
        </div>
      </div>
    </section>

    <!-- Core tracks -->
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 class="text-2xl font-bold text-white sm:text-3xl">Core CTF Tracks</h2>
          <p class="mt-1 text-sm text-slate-400">
            Synced automatically from our Obsidian knowledge vault (<code class="text-cyan-300"
              >ctf-roadmap</code
            >).
          </p>
        </div>
        <NuxtLink
          to="/guide/03-getting-started/master-roadmap-12-months"
          class="text-sm font-medium text-cyan-300 hover:underline"
        >
          View 12-Month Roadmap →
        </NuxtLink>
      </div>

      <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <NuxtLink
          v-for="track in coreTracks"
          :key="track.tag"
          :to="track.to"
          class="group rounded-xl border border-border bg-surface p-5 transition hover:border-cyan-500/40 hover:bg-surface-elevated"
        >
          <span
            class="rounded border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-300"
          >
            {{ track.tag }}
          </span>
          <h3 class="mt-3 text-lg font-semibold text-white group-hover:text-cyan-200">
            {{ track.name }}
          </h3>
          <p class="mt-1.5 text-sm text-slate-400">
            {{ track.desc }}
          </p>
        </NuxtLink>
      </div>
    </section>

    <!-- Vault workflow banner -->
    <section class="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <div
        class="rounded-2xl border border-border bg-gradient-to-br from-surface to-surface-elevated p-6 sm:p-10"
      >
        <div class="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div class="max-w-2xl">
            <h2 class="text-xl font-bold text-white sm:text-2xl">
              Always Up to Date · GitOps Knowledge Base
            </h2>
            <p class="mt-2 text-sm text-slate-300 sm:text-base">
              We write and update notes directly in Obsidian with
              <code class="text-cyan-300">[[WikiLinks]]</code> and callouts. Every push to
              <code class="text-cyan-300">team-bytesbit/ctf-roadmap</code> rebuilds and deploys this
              site automatically via GitHub Actions and Cloudflare Pages.
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap gap-3">
            <NuxtLink
              to="/resources"
              class="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              Tools & Platforms
            </NuxtLink>
            <a
              :href="team.roadmapRepo"
              target="_blank"
              rel="noopener noreferrer"
              class="rounded-lg border border-border bg-canvas px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40"
            >
              GitHub Repo ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
