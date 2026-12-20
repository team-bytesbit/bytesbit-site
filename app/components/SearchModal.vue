<script setup lang="ts">
import searchData from '~~/shared/data/generated/search-index.json'
import type { GuideSearchItem } from '~~/shared/types'

const open = defineModel<boolean>('open', { default: false })
const query = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

const items = searchData as GuideSearchItem[]

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return items.slice(0, 8)
  return items
    .filter((item) => {
      return (
        item.title.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)) ||
        item.content.toLowerCase().includes(q)
      )
    })
    .slice(0, 12)
})

function close() {
  open.value = false
}

watch(open, (val) => {
  if (val) {
    nextTick(() => inputRef.value?.focus())
  } else {
    query.value = ''
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm"
      @click.self="close"
      @keydown.esc="close"
    >
      <div
        class="w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-surface shadow-2xl"
      >
        <div class="flex items-center gap-3 border-b border-border px-4 py-3">
          <span class="font-mono text-sm text-cyan-400">&gt;</span>
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            placeholder="Search CTF guide (Bangla or English)..."
            class="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <button
            type="button"
            class="rounded border border-border px-2 py-0.5 font-mono text-[10px] text-slate-400 hover:text-white"
            @click="close"
          >
            ESC
          </button>
        </div>

        <div class="max-h-96 overflow-y-auto p-2">
          <p v-if="!results.length" class="px-4 py-8 text-center text-sm text-slate-400">
            No matching notes found for "{{ query }}".
          </p>
          <NuxtLink
            v-for="item in results"
            :key="item.slug"
            :to="`/guide/${item.slug}`"
            class="block rounded-lg px-3.5 py-2.5 transition hover:bg-surface-elevated"
            @click="close"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium text-white">{{ item.title }}</span>
              <span class="shrink-0 font-mono text-[11px] text-cyan-400/90">{{
                item.section
              }}</span>
            </div>
            <p class="mt-0.5 line-clamp-1 text-xs text-slate-400 font-bn">
              {{ item.excerpt }}
            </p>
          </NuxtLink>
        </div>
      </div>
    </div>
  </Teleport>
</template>
