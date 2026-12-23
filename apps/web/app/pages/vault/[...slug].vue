<script setup lang="ts">
import type { VaultNote, VaultSection } from '@bytesbit/types'

definePageMeta({
  middleware: ['auth']
})

const route = useRoute()
const { logout } = useAuth()

const slugParam = computed(() => {
  const s = route.params.slug
  return Array.isArray(s) ? s.join('/') : String(s || '')
})

const sections = ref<VaultSection[]>([])
const note = ref<VaultNote | null>(null)
const articleRef = ref<HTMLElement | null>(null)
const loading = ref(true)
const errorMsg = ref('')
const sidebarOpen = ref(false)

function attachCopyButtons() {
  const el = articleRef.value
  if (!el) return
  el.querySelectorAll('pre').forEach((pre) => {
    if (pre.parentElement?.querySelector('.copy-code-btn')) return
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = 'COPY'
    btn.setAttribute('aria-label', 'Copy code block')
    btn.className =
      'copy-code-btn absolute left-3 top-2 border border-white/20 bg-black px-2 py-0.5 font-mono text-[10px] tracking-widest text-gray-text hover:border-primary hover:text-white'
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent || ''
      try {
        await navigator.clipboard.writeText(code)
        btn.textContent = 'COPIED'
        setTimeout(() => {
          btn.textContent = 'COPY'
        }, 1500)
      } catch {
        btn.textContent = 'FAILED'
      }
    })
    pre.parentElement?.classList.add('relative')
    pre.classList.add('pt-9')
    pre.parentElement?.appendChild(btn)
  })
}

async function loadData() {
  loading.value = true
  errorMsg.value = ''
  try {
    const [idxRes, noteRes] = await Promise.all([
      fetch('/api/vault/index', { credentials: 'include' }),
      fetch(`/api/vault/notes/${encodeURIComponent(slugParam.value)}`, {
        credentials: 'include'
      })
    ])

    if (idxRes.ok) {
      const idxData = (await idxRes.json()) as { ok: boolean; sections?: VaultSection[] }
      sections.value = idxData.sections || []
    }

    if (noteRes.status === 401) {
      await navigateTo(`/login?redirect=${encodeURIComponent(route.fullPath)}`)
      return
    }

    const noteData = (await noteRes.json()) as { ok: boolean; note?: VaultNote; error?: string }
    if (!noteRes.ok || !noteData.ok || !noteData.note) {
      errorMsg.value = noteData.error || 'Private note could not be loaded.'
      note.value = null
      return
    }

    note.value = noteData.note
    useHead({
      title: `${noteData.note.title} · Vault`,
      meta: [{ name: 'robots', content: 'noindex, nofollow' }]
    })
    await nextTick()
    attachCopyButtons()
  } catch {
    errorMsg.value = 'Network error while fetching private note from R2.'
  } finally {
    loading.value = false
  }
}

watch(slugParam, loadData, { immediate: true })
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-10">
    <div class="mb-6 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
      <div class="flex items-center gap-3">
        <NuxtLink
          to="/vault"
          class="font-mono text-xs tracking-widest uppercase text-primary hover:text-white"
        >
          ← VAULT
        </NuxtLink>
        <span class="text-white/20">/</span>
        <span class="font-bn text-xs text-gray-text">
          {{ note?.sectionTitleBn || 'Private Note' }}
        </span>
      </div>

      <div class="flex items-center gap-3">
        <button
          type="button"
          class="lg:hidden border border-white/20 px-3 py-1 font-mono text-[11px] text-white"
          @click="sidebarOpen = !sidebarOpen"
        >
          {{ sidebarOpen ? 'HIDE' : 'MENU' }}
        </button>
        <button
          type="button"
          class="font-mono text-[11px] tracking-widest uppercase text-gray-text hover:text-primary"
          @click="logout"
        >
          SIGN OUT
        </button>
      </div>
    </div>

    <div
      v-if="loading"
      aria-live="polite"
      class="py-16 font-mono text-xs tracking-widest uppercase text-gray-text"
    >
      Fetching note from private R2 bucket…
    </div>

    <div
      v-else-if="errorMsg"
      class="border border-primary/60 bg-primary/10 px-6 py-5 font-mono text-xs text-white"
    >
      {{ errorMsg }}
    </div>

    <div v-else-if="note" class="grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)_200px]">
      <!-- Sidebar -->
      <aside class="lg:block" :class="sidebarOpen ? 'block' : 'hidden'">
        <div class="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 space-y-5">
          <div v-for="section in sections" :key="section.key">
            <div
              class="mb-1.5 font-bn text-[11px] font-bold uppercase tracking-wide text-gray-text"
            >
              {{ section.titleBn }}
            </div>
            <ul class="space-y-0.5 border-l border-white/10 pl-2.5">
              <li v-for="item in section.items" :key="item.slug">
                <NuxtLink
                  :to="`/vault/${item.slug}`"
                  class="block px-2 py-1 text-[13px] transition-colors"
                  :class="
                    item.slug === note.slug
                      ? 'border-l-2 border-primary bg-surface text-white font-medium -ml-[11px] pl-[17px]'
                      : 'text-gray-text hover:text-white'
                  "
                  @click="sidebarOpen = false"
                >
                  {{ item.title }}
                </NuxtLink>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      <!-- Main Article -->
      <article ref="articleRef" class="min-w-0">
        <div class="mb-4 flex flex-wrap items-center gap-4 font-mono text-[11px] text-gray-text">
          <span>{{ note.readingMinutes }} MIN READ</span>
          <span>{{ note.wordCount }} WORDS</span>
          <span class="text-primary">PRIVATE</span>
        </div>

        <div class="prose-vault" v-html="note.html" />

        <div
          v-if="note.tags.length"
          class="mt-10 pt-5 border-t border-white/10 flex flex-wrap gap-2"
        >
          <span
            v-for="tag in note.tags"
            :key="tag"
            class="border border-white/15 bg-surface px-2.5 py-0.5 font-mono text-[11px] text-gray-text"
          >
            #{{ tag }}
          </span>
        </div>

        <nav class="mt-8 grid gap-4 sm:grid-cols-2">
          <NuxtLink
            v-if="note.prev"
            :to="`/vault/${note.prev.slug}`"
            class="border border-white/10 bg-surface p-4 transition-colors hover:border-primary"
          >
            <div class="font-mono text-[10px] tracking-widest uppercase text-gray-text">
              ← Previous
            </div>
            <div class="mt-1 text-sm font-medium text-white">{{ note.prev.title }}</div>
          </NuxtLink>
          <div v-else />

          <NuxtLink
            v-if="note.next"
            :to="`/vault/${note.next.slug}`"
            class="border border-white/10 bg-surface p-4 text-right transition-colors hover:border-primary"
          >
            <div class="font-mono text-[10px] tracking-widest uppercase text-gray-text">Next →</div>
            <div class="mt-1 text-sm font-medium text-white">{{ note.next.title }}</div>
          </NuxtLink>
        </nav>
      </article>

      <!-- Right TOC -->
      <aside class="hidden lg:block">
        <div v-if="note.toc.length" class="sticky top-24">
          <div class="mb-2 font-mono text-[10px] tracking-[0.2em] uppercase text-gray-text">
            On This Page
          </div>
          <ul class="space-y-1.5 border-l border-white/10 pl-3 text-xs">
            <li
              v-for="heading in note.toc"
              :key="heading.id"
              :class="heading.depth === 3 ? 'pl-3' : ''"
            >
              <a
                :href="`#${heading.id}`"
                class="block leading-snug text-gray-text transition-colors hover:text-primary"
              >
                {{ heading.text }}
              </a>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>
