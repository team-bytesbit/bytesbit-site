<script setup lang="ts">
const { data } = await useFetch<{
  ok: boolean
  competitions: {
    id: string
    slug: string
    title: string
    format: string
    status: string
    description: string
  }[]
}>('/api/ctf/competitions', { server: false })
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-20">
    <div class="w-16 h-[2px] bg-primary mb-5" />
    <div class="font-mono text-xs tracking-[0.25em] uppercase text-primary">
      // JEOPARDY CTF PLATFORM (SKELETON)
    </div>
    <h1 class="mt-2 text-4xl sm:text-6xl font-bold tracking-tight text-white">
      COMPETITIONS<span class="text-primary">.</span>
    </h1>
    <p class="mt-4 max-w-2xl text-sm text-gray-text leading-relaxed">
      Isolated frontend for Bit Bytes hosted CTF competitions (<code class="text-white"
        >ctf.bytesbit.tech</code
      >). Backed by its own Worker (<code class="text-white">@bytesbit/ctf-api</code>) and dedicated
      D1 database.
    </p>

    <div
      v-if="!data?.competitions?.length"
      class="mt-12 border border-dashed border-white/20 bg-surface p-12 text-center"
    >
      <div class="font-mono text-xs tracking-[0.25em] text-primary uppercase">// READY</div>
      <h2 class="mt-3 text-xl font-bold text-white">No Live Competitions Yet</h2>
      <p class="mt-2 text-sm text-gray-text">
        Structure is ready — add participant auth, team registration, challenges, and flag
        submission logic next.
      </p>
    </div>

    <div v-else class="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
      <div
        v-for="comp in data.competitions"
        :key="comp.id"
        class="border border-white/10 bg-surface p-6"
      >
        <div class="flex items-center justify-between font-mono text-[10px] uppercase">
          <span class="text-primary">{{ comp.format }}</span>
          <span class="border border-white/20 px-2 py-0.5 text-white">{{ comp.status }}</span>
        </div>
        <h2 class="mt-3 text-xl font-bold text-white">{{ comp.title }}</h2>
        <p class="mt-2 text-sm text-gray-text">{{ comp.description }}</p>
      </div>
    </div>
  </div>
</template>
