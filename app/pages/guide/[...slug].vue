<script setup lang="ts">
import guideIndex from '~~/shared/data/generated/guide-index.json'
import guidePages from '~~/shared/data/generated/guide-pages.json'
import type { GuidePage } from '~~/shared/types'

const route = useRoute()
const allPages = guidePages as Record<string, GuidePage>

const slugParam = computed(() => {
  const s = route.params.slug
  return Array.isArray(s) ? s.join('/') : String(s || '')
})

const page = computed(() => allPages[slugParam.value] || null)
const sidebarOpen = ref(false)

if (!page.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Guide page "${slugParam.value}" not found`
  })
}

useHead({
  title: computed(() => page.value?.title || 'CTF Guide')
})
</script>

<template>
  <div v-if="page" class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <!-- Mobile sidebar toggle -->
    <div class="mb-4 lg:hidden">
      <button
        type="button"
        class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-200"
        @click="sidebarOpen = !sidebarOpen"
      >
        {{ sidebarOpen ? 'Hide Guide Menu' : 'Show Guide Menu' }}
      </button>
    </div>

    <div class="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)_220px]">
      <!-- Left Sidebar -->
      <aside class="lg:block" :class="sidebarOpen ? 'block' : 'hidden'">
        <div class="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 space-y-5">
          <div v-for="section in guideIndex.sections" :key="section.key">
            <div class="mb-1.5 font-bn text-xs font-bold uppercase tracking-wide text-slate-400">
              {{ section.titleBn }}
            </div>
            <ul class="space-y-0.5 border-l border-border pl-2.5">
              <li v-for="item in section.items" :key="item.slug">
                <NuxtLink
                  :to="`/guide/${item.slug}`"
                  class="block rounded px-2 py-1 text-[13px] transition"
                  :class="
                    item.slug === page.slug
                      ? 'bg-cyan-500/10 font-medium text-cyan-300'
                      : 'text-slate-400 hover:bg-surface hover:text-slate-100'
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
      <article class="min-w-0">
        <div
          class="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 text-xs text-slate-400"
        >
          <div class="flex flex-wrap items-center gap-2">
            <NuxtLink to="/guide" class="hover:text-cyan-300">Guide</NuxtLink>
            <span>/</span>
            <span class="font-bn text-slate-300">{{ page.sectionTitleBn }}</span>
          </div>
          <div class="flex items-center gap-3 font-mono">
            <span>{{ page.readingMinutes }} min read</span>
            <a
              :href="page.editUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-cyan-400 hover:underline"
            >
              Edit on GitHub ↗
            </a>
          </div>
        </div>

        <div class="prose-ctf" v-html="page.html" />

        <!-- Tags -->
        <div v-if="page.tags.length" class="mt-10 flex flex-wrap gap-2 border-t border-border pt-6">
          <span
            v-for="tag in page.tags"
            :key="tag"
            class="rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-xs text-slate-400"
          >
            #{{ tag }}
          </span>
        </div>

        <!-- Prev / Next -->
        <nav class="mt-8 grid gap-4 sm:grid-cols-2">
          <NuxtLink
            v-if="page.prev"
            :to="`/guide/${page.prev.slug}`"
            class="rounded-xl border border-border bg-surface p-4 transition hover:border-cyan-500/40"
          >
            <div class="text-xs text-slate-500">← Previous</div>
            <div class="mt-1 font-medium text-white">{{ page.prev.title }}</div>
          </NuxtLink>
          <div v-else />

          <NuxtLink
            v-if="page.next"
            :to="`/guide/${page.next.slug}`"
            class="rounded-xl border border-border bg-surface p-4 text-right transition hover:border-cyan-500/40"
          >
            <div class="text-xs text-slate-500">Next →</div>
            <div class="mt-1 font-medium text-white">{{ page.next.title }}</div>
          </NuxtLink>
        </nav>
      </article>

      <!-- Right TOC -->
      <aside class="hidden lg:block">
        <div v-if="page.toc.length" class="sticky top-24">
          <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            On This Page
          </div>
          <ul class="space-y-1.5 border-l border-border pl-3 text-xs">
            <li
              v-for="heading in page.toc"
              :key="heading.id"
              :class="heading.depth === 3 ? 'pl-3' : ''"
            >
              <a
                :href="`#${heading.id}`"
                class="block leading-snug text-slate-400 transition hover:text-cyan-300"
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
