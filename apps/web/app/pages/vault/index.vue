<script setup lang="ts">
import type { VaultSection } from '@bytesbit/types'

definePageMeta({
  middleware: ['auth']
})

useHead({
  title: 'Private Vault',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
})

const { user, logout } = useAuth()

const sections = ref<VaultSection[]>([])
const totalNotes = ref(0)
const loading = ref(true)
const errorMsg = ref('')

const searchQuery = ref('')
const searchResults = ref<
  { slug: string; title: string; section: string; excerpt: string; readingMinutes: number }[]
>([])
const searching = ref(false)

async function loadIndex() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await fetch('/api/vault/index', { credentials: 'include' })
    const data = (await res.json()) as {
      ok: boolean
      totalNotes?: number
      sections?: VaultSection[]
      error?: string
    }
    if (!res.ok || !data.ok) {
      errorMsg.value = data.error || 'Failed to load private vault index.'
      return
    }
    sections.value = data.sections || []
    totalNotes.value = data.totalNotes || 0
  } catch {
    errorMsg.value = 'Network error while reaching vault API.'
  } finally {
    loading.value = false
  }
}

let debounceTimer: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, (val) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  const q = val.trim()
  if (!q) {
    searchResults.value = []
    return
  }
  debounceTimer = setTimeout(async () => {
    searching.value = true
    try {
      const res = await fetch(`/api/vault/search?q=${encodeURIComponent(q)}`, {
        credentials: 'include'
      })
      const data = (await res.json()) as {
        ok: boolean
        results?: typeof searchResults.value
      }
      searchResults.value = data.ok && data.results ? data.results : []
    } finally {
      searching.value = false
    }
  }, 220)
})

onMounted(loadIndex)
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-16">
    <!-- Vault Header -->
    <div
      class="flex flex-col md:flex-row md:items-end md:justify-between gap-6 pb-8 border-b border-white/10"
    >
      <div>
        <div class="flex items-center gap-3 mb-3">
          <span class="inline-block h-2 w-2 bg-primary" />
          <span class="font-mono text-xs tracking-[0.25em] uppercase text-primary">
            PRIVATE · AUTHENTICATED
          </span>
        </div>
        <h1 class="text-4xl sm:text-5xl font-bold tracking-tight text-white">
          TEAM VAULT<span class="text-primary">.</span>
        </h1>
        <p class="mt-2 font-mono text-xs text-gray-text">
          Signed in as <span class="text-white">{{ user?.displayName || user?.username }}</span> ({{
            user?.role
          }}) · {{ totalNotes }} encrypted-access notes in R2/D1
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="btn-tactical text-xs font-medium tracking-widest border border-white/25 text-white px-4 py-2.5 hover:border-primary hover:text-primary"
          @click="logout"
        >
          SIGN OUT
        </button>
      </div>
    </div>

    <!-- Search Bar (D1 authenticated search) -->
    <div class="mt-8">
      <label for="vault-search" class="sr-only">Search private notes</label>
      <input
        id="vault-search"
        v-model="searchQuery"
        name="vault-search"
        type="search"
        autocomplete="off"
        placeholder="Search private notes (Bangla or English)…"
        class="w-full border border-white/20 bg-surface px-4 py-3.5 text-sm text-white placeholder-white/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none"
      />

      <div v-if="searchQuery.trim()" class="mt-3 border border-white/15 bg-black">
        <div v-if="searching" aria-live="polite" class="px-4 py-4 font-mono text-xs text-gray-text">
          Searching D1 index…
        </div>
        <div v-else-if="!searchResults.length" class="px-4 py-4 font-mono text-xs text-gray-text">
          No matching private notes found.
        </div>
        <div v-else class="divide-y divide-white/10">
          <NuxtLink
            v-for="item in searchResults"
            :key="item.slug"
            :to="`/vault/${item.slug}`"
            class="block px-4 py-3.5 transition-colors hover:bg-surface"
          >
            <div class="flex items-center justify-between gap-3">
              <span class="font-medium text-white">{{ item.title }}</span>
              <span class="font-mono text-[11px] text-primary shrink-0">{{ item.section }}</span>
            </div>
            <p class="mt-1 font-bn text-xs text-gray-text line-clamp-1">{{ item.excerpt }}</p>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Loading / Error / Empty states -->
    <div
      v-if="loading"
      aria-live="polite"
      class="mt-12 font-mono text-xs tracking-widest uppercase text-gray-text"
    >
      Loading private vault index from D1…
    </div>

    <div
      v-else-if="errorMsg"
      class="mt-10 border border-primary/60 bg-primary/10 px-6 py-5 font-mono text-xs text-white"
    >
      {{ errorMsg }}
    </div>

    <div
      v-else-if="!sections.length"
      class="mt-12 border border-dashed border-white/20 bg-surface p-10 text-center"
    >
      <div class="font-mono text-xs tracking-[0.25em] text-primary uppercase">// VAULT EMPTY</div>
      <h2 class="mt-3 text-xl font-bold text-white">No notes synced to D1/R2 yet</h2>
      <p class="mt-2 max-w-lg mx-auto text-sm text-gray-text">
        Run <code class="text-white">pnpm run vault:build</code> and
        <code class="text-white">pnpm run vault:push</code> with your
        <code class="text-primary">VAULT_SYNC_TOKEN</code> to upload your private Obsidian notes
        securely.
      </p>
    </div>

    <!-- Sections Grid -->
    <div
      v-else
      class="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-white/10"
    >
      <section
        v-for="section in sections"
        :key="section.key"
        class="border-r border-b border-white/10 bg-black p-6"
      >
        <div class="font-mono text-[10px] tracking-[0.25em] uppercase text-primary">
          {{ section.title }}
        </div>
        <h2 class="mt-1 font-bn text-lg font-bold text-white">
          {{ section.titleBn }}
        </h2>

        <ul class="mt-4 space-y-1.5">
          <li v-for="item in section.items" :key="item.slug">
            <NuxtLink
              :to="`/vault/${item.slug}`"
              class="flex items-center justify-between gap-2 px-2 py-1.5 text-sm text-gray-text transition-colors hover:bg-surface hover:text-white"
            >
              <span class="truncate">{{ item.title }}</span>
              <span class="shrink-0 font-mono text-[10px] text-white/40">
                {{ item.readingMinutes }}m
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
