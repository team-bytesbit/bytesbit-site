<script setup lang="ts">
const emit = defineEmits<{ 'open-search': [] }>()
const route = useRoute()
const mobileOpen = ref(false)

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Guide', to: '/guide' },
  { label: 'Writeups', to: '/writeups' },
  { label: 'Resources', to: '/resources' },
  { label: 'Team', to: '/team' },
  { label: 'About', to: '/about' }
]

function isActive(path: string) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

watch(
  () => route.path,
  () => {
    mobileOpen.value = false
  }
)
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-border/80 bg-canvas/85 backdrop-blur-md">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
      <NuxtLink to="/" class="flex items-center gap-2.5 group">
        <span
          class="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 font-mono text-sm font-bold text-cyan-300 transition group-hover:border-cyan-400/60"
        >
          BB
        </span>
        <div class="leading-tight">
          <div class="font-bold tracking-tight text-white">Bit Bytes</div>
          <div class="font-mono text-[10px] text-slate-400">bytesbit.tech</div>
        </div>
      </NuxtLink>

      <nav class="hidden md:flex items-center gap-1">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="rounded-md px-3 py-1.5 text-sm font-medium transition"
          :class="
            isActive(item.to)
              ? 'bg-cyan-500/10 text-cyan-300'
              : 'text-slate-300 hover:bg-surface-elevated hover:text-white'
          "
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-slate-400 transition hover:border-cyan-500/40 hover:text-slate-200"
          @click="emit('open-search')"
        >
          <span>Search guide...</span>
          <kbd
            class="hidden sm:inline rounded border border-border bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-slate-500"
          >
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          class="md:hidden rounded-lg border border-border bg-surface p-2 text-slate-300 hover:text-white"
          aria-label="Toggle menu"
          @click="mobileOpen = !mobileOpen"
        >
          <span class="block h-0.5 w-4 bg-current mb-1" />
          <span class="block h-0.5 w-4 bg-current mb-1" />
          <span class="block h-0.5 w-4 bg-current" />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="md:hidden border-t border-border bg-surface px-4 py-3 space-y-1">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="block rounded-md px-3 py-2 text-sm font-medium transition"
        :class="
          isActive(item.to)
            ? 'bg-cyan-500/10 text-cyan-300'
            : 'text-slate-300 hover:bg-surface-elevated hover:text-white'
        "
      >
        {{ item.label }}
      </NuxtLink>
    </div>
  </header>
</template>
