<script setup lang="ts">
import team from '~~/shared/data/team.json'

const route = useRoute()
const mobileOpen = ref(false)
const { user } = useAuth()

const navItems = [
  { label: 'HOME', to: '/' },
  { label: 'ABOUT', to: '/about' },
  { label: 'MEMBERS', to: '/members' },
  { label: 'RESOURCES', to: '/resources' },
  { label: 'WRITEUPS', to: '/writeups' },
  { label: 'STATS', to: '/stats' },
  { label: 'EVENTS', to: '/events' },
  { label: 'CONTACT', to: '/contact' },
  { label: 'VAULT', to: '/vault' }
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
  <nav class="fixed top-0 left-0 w-full z-50 bg-black/85 backdrop-blur-sm border-b border-white/10">
    <div class="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
      <NuxtLink to="/" class="flex items-center gap-3 group" aria-label="Bit Bytes Home">
        <img src="/logo.svg" alt="Bit Bytes Logo" width="32" height="32" class="h-8 w-8 shrink-0" />
        <span
          translate="no"
          class="text-lg font-bold tracking-wider text-foreground group-hover:text-primary transition-colors duration-200"
        >
          BIT <span class="text-primary">BYTES</span>
        </span>
      </NuxtLink>

      <div class="hidden md:flex items-center gap-7">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :aria-current="isActive(item.to) ? 'page' : undefined"
          class="text-xs font-medium tracking-widest transition-colors duration-200"
          :class="isActive(item.to) ? 'text-primary' : 'text-gray-text hover:text-primary'"
        >
          <span v-if="item.to === '/vault'" class="inline-flex items-center gap-1.5">
            <span class="inline-block h-1.5 w-1.5" :class="user ? 'bg-white' : 'bg-primary'" />
            {{ item.label }}
          </span>
          <span v-else>{{ item.label }}</span>
        </NuxtLink>
      </div>

      <div class="flex items-center gap-3">
        <a
          :href="team.ctftimeUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-tactical hidden sm:inline-block text-xs font-medium tracking-widest border border-primary text-primary px-4 py-2 hover:bg-primary hover:text-black"
        >
          CTFTIME
        </a>

        <button
          type="button"
          class="md:hidden border border-white/20 px-3 py-1.5 text-xs font-mono tracking-widest text-white hover:border-primary hover:text-primary"
          :aria-expanded="mobileOpen"
          aria-label="Toggle navigation menu"
          @click="mobileOpen = !mobileOpen"
        >
          {{ mobileOpen ? 'CLOSE' : 'MENU' }}
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="md:hidden bg-black border-t border-white/10 px-6 py-4 space-y-2">
      <NuxtLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="block py-2 text-xs font-medium tracking-widest border-b border-white/5"
        :class="isActive(item.to) ? 'text-primary' : 'text-gray-text hover:text-white'"
      >
        {{ item.label }}
      </NuxtLink>
      <a
        :href="team.ctftimeUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="mt-3 block text-center text-xs font-medium tracking-widest border border-primary text-primary px-4 py-2.5 hover:bg-primary hover:text-black"
      >
        CTFTIME ↗
      </a>
    </div>
  </nav>
</template>
