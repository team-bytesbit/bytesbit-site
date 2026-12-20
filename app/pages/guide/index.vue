<script setup lang="ts">
import guideIndex from '~~/shared/data/generated/guide-index.json'

useHead({
  title: 'CTF Guide'
})
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6">
    <div class="max-w-3xl">
      <div class="font-mono text-xs uppercase tracking-wider text-cyan-400">
        Knowledge Base · Obsidian Vault
      </div>
      <h1 class="mt-2 text-3xl font-bold text-white sm:text-4xl">CTF Team Guide (বাংলা)</h1>
      <p class="mt-3 font-bn text-base text-slate-300">
        বিগিনার থেকে ইন্টারমিডিয়েট CTF প্লেয়ারদের জন্য সাজানো সম্পূর্ণ গাইডলাইন, রোডম্যাপ, টুলস চিটশিট ও
        টেমপ্লেট। সবগুলো নোট সরাসরি <code class="text-cyan-300">team-bytesbit/ctf-roadmap</code> থেকে
        সিঙ্ক করা হয়েছে।
      </p>
      <div class="mt-4 flex flex-wrap gap-3 text-xs font-mono text-slate-400">
        <span class="rounded border border-border bg-surface px-2.5 py-1"
          >{{ guideIndex.totalFiles }} notes</span
        >
        <span class="rounded border border-border bg-surface px-2.5 py-1"
          >{{ guideIndex.totalWikiLinks }} [[WikiLinks]]</span
        >
        <span class="rounded border border-border bg-surface px-2.5 py-1"
          >Source: {{ guideIndex.source }}</span
        >
      </div>
    </div>

    <div class="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      <section
        v-for="section in guideIndex.sections"
        :key="section.key"
        class="rounded-xl border border-border bg-surface p-5"
      >
        <h2 class="font-bn text-lg font-bold text-white">
          {{ section.titleBn }}
        </h2>
        <p class="font-mono text-[11px] uppercase tracking-wider text-slate-500">
          {{ section.title }}
        </p>

        <ul class="mt-4 space-y-2">
          <li v-for="item in section.items" :key="item.slug">
            <NuxtLink
              :to="`/guide/${item.slug}`"
              class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm text-slate-300 transition hover:bg-surface-elevated hover:text-cyan-300"
            >
              <span class="truncate">{{ item.title }}</span>
              <span class="shrink-0 font-mono text-[10px] text-slate-500"
                >{{ item.readingMinutes }}m</span
              >
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
