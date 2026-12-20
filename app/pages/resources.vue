<script setup lang="ts">
useHead({
  title: 'Resources'
})

const resourceGroups = [
  {
    title: 'Beginner Practice Platforms',
    items: [
      {
        name: 'picoCTF / PicoGym',
        note: 'Best first Jeopardy CTF practice',
        url: 'https://picoctf.org'
      },
      {
        name: 'OverTheWire (Bandit)',
        note: 'Essential Linux wargames',
        url: 'https://overthewire.org/wargames/bandit/'
      },
      {
        name: 'PortSwigger Academy',
        note: 'Top free Web security labs',
        url: 'https://portswigger.net/web-security'
      },
      {
        name: 'CryptoHack',
        note: 'Interactive cryptography challenges',
        url: 'https://cryptohack.org'
      },
      {
        name: 'pwn.college',
        note: 'Structured Pwn, Rev & systems courses',
        url: 'https://pwn.college'
      },
      { name: 'TryHackMe', note: 'Guided beginner security paths', url: 'https://tryhackme.com' }
    ]
  },
  {
    title: 'Reference & Cheatsheets',
    items: [
      {
        name: 'CyberChef',
        note: 'Encoding/decoding Swiss army knife',
        url: 'https://gchq.github.io/CyberChef/'
      },
      {
        name: 'HackTricks',
        note: 'Comprehensive pentest & CTF wiki',
        url: 'https://book.hacktricks.xyz'
      },
      {
        name: 'GTFOBins',
        note: 'Unix binary privilege escalation',
        url: 'https://gtfobins.github.io'
      },
      {
        name: 'PayloadsAllTheThings',
        note: 'Curated web & exploit payloads',
        url: 'https://github.com/swisskyrepo/PayloadsAllTheThings'
      },
      { name: 'CTFtime', note: 'Event calendar, rankings & writeups', url: 'https://ctftime.org' },
      { name: 'CTF Wiki', note: 'Deep technical CTF reference', url: 'https://ctf-wiki.org' }
    ]
  }
]
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6">
    <div class="max-w-2xl">
      <div class="font-mono text-xs uppercase tracking-wider text-cyan-400">Curated Toolkit</div>
      <h1 class="mt-2 text-3xl font-bold text-white sm:text-4xl">Resources & Tools</h1>
      <p class="mt-3 text-slate-300">
        Quick-access practice platforms and references curated from our vault. For full Bengali
        notes, jump to the synced cheatsheets below.
      </p>
      <div class="mt-5 flex flex-wrap gap-3">
        <NuxtLink
          to="/guide/09-resources/tools-cheatsheet"
          class="rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
        >
          Tools Cheatsheet (বাংলা) →
        </NuxtLink>
        <NuxtLink
          to="/guide/09-resources/platforms-and-resources"
          class="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-white hover:border-cyan-500/40"
        >
          Full Platforms List →
        </NuxtLink>
      </div>
    </div>

    <div class="mt-10 grid gap-8 lg:grid-cols-2">
      <section v-for="group in resourceGroups" :key="group.title">
        <h2 class="text-xl font-bold text-white">{{ group.title }}</h2>
        <div class="mt-4 space-y-3">
          <a
            v-for="item in group.items"
            :key="item.name"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3.5 transition hover:border-cyan-500/40 hover:bg-surface-elevated"
          >
            <div>
              <div class="font-semibold text-white">{{ item.name }}</div>
              <div class="text-xs text-slate-400">{{ item.note }}</div>
            </div>
            <span class="font-mono text-xs text-cyan-400">↗</span>
          </a>
        </div>
      </section>
    </div>
  </div>
</template>
