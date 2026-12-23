<script setup lang="ts">
useHead({
  title: 'Resources',
  meta: [
    {
      name: 'description',
      content:
        'Curated public CTF practice platforms, tools, and cybersecurity references maintained by Bit Bytes.'
    }
  ]
})

interface PublicResource {
  id: string
  title: string
  category: 'Practice Platforms' | 'Tools & Utilities' | 'Cheatsheets' | 'Web Security'
  tags: string[]
  description: string
  url: string
}

const resources: PublicResource[] = [
  {
    id: 'picoctf',
    title: 'picoCTF / PicoGym',
    category: 'Practice Platforms',
    tags: ['beginner', 'jeopardy', 'free'],
    description: 'Accessible Jeopardy-style challenges ideal for building core CTF fundamentals.',
    url: 'https://picoctf.org'
  },
  {
    id: 'overthewire',
    title: 'OverTheWire (Bandit)',
    category: 'Practice Platforms',
    tags: ['linux', 'wargame', 'free'],
    description: 'Progressive SSH wargames covering shell navigation, permissions, and pipes.',
    url: 'https://overthewire.org/wargames/bandit/'
  },
  {
    id: 'portswigger',
    title: 'PortSwigger Web Security Academy',
    category: 'Web Security',
    tags: ['web', 'sqli', 'xss', 'free'],
    description: 'Hands-on web exploitation labs covering OWASP and modern server-side bugs.',
    url: 'https://portswigger.net/web-security'
  },
  {
    id: 'cryptohack',
    title: 'CryptoHack',
    category: 'Practice Platforms',
    tags: ['crypto', 'math', 'free'],
    description: 'Interactive cryptography platform ranging from XOR to RSA and elliptic curves.',
    url: 'https://cryptohack.org'
  },
  {
    id: 'pwn-college',
    title: 'pwn.college',
    category: 'Practice Platforms',
    tags: ['pwn', 'rev', 'binary', 'free'],
    description:
      'Structured university-grade modules for binary exploitation and reverse engineering.',
    url: 'https://pwn.college'
  },
  {
    id: 'cyberchef',
    title: 'CyberChef',
    category: 'Tools & Utilities',
    tags: ['encoding', 'crypto', 'browser'],
    description: 'Browser-based Swiss army knife for decoding, hashing, xor, and data transforms.',
    url: 'https://gchq.github.io/CyberChef/'
  },
  {
    id: 'hacktricks',
    title: 'HackTricks',
    category: 'Cheatsheets',
    tags: ['pentest', 'ctf', 'reference'],
    description: 'Community-maintained methodology and attack technique reference wiki.',
    url: 'https://book.hacktricks.xyz'
  },
  {
    id: 'gtfobins',
    title: 'GTFOBins',
    category: 'Cheatsheets',
    tags: ['linux', 'privesc', 'reference'],
    description: 'Curated list of Unix binaries useful for authorized privilege escalation labs.',
    url: 'https://gtfobins.github.io'
  }
]

const categories = ['All', ...new Set(resources.map((r) => r.category))]
const selectedCategory = ref('All')
const query = ref('')

const filteredResources = computed(() => {
  const q = query.value.trim().toLowerCase()
  return resources.filter((r) => {
    const matchesCat = selectedCategory.value === 'All' || r.category === selectedCategory.value
    const matchesQ =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.tags.some((t) => t.toLowerCase().includes(q))
    return matchesCat && matchesQ
  })
})
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-24">
    <div class="pb-10 border-b border-white/10">
      <div class="flex items-center gap-4 mb-4">
        <div class="w-12 h-[2px] bg-primary" />
        <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
          Public Knowledge Hub
        </span>
      </div>
      <h1 class="text-4xl sm:text-6xl font-bold tracking-tight text-white">
        RESOURCES<span class="text-primary">.</span>
      </h1>
      <p class="mt-4 max-w-2xl text-sm text-gray-text leading-relaxed">
        Curated public platforms, tools, and cheatsheets recommended for ethical CTF practice.
        Internal team notes stay strictly inside the private vault.
      </p>
    </div>

    <div class="mt-8 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="btn-tactical px-3.5 py-2 font-mono text-[11px] uppercase tracking-widest border"
          :class="
            selectedCategory === cat
              ? 'border-primary bg-primary text-black font-bold'
              : 'border-white/15 text-gray-text hover:border-primary hover:text-white'
          "
          @click="selectedCategory = cat"
        >
          {{ cat }}
        </button>
      </div>

      <div class="w-full md:w-72">
        <label for="resource-search" class="sr-only">Search public resources</label>
        <input
          id="resource-search"
          v-model="query"
          name="resource-search"
          type="search"
          autocomplete="off"
          placeholder="Filter resources…"
          class="w-full border border-white/20 bg-surface px-4 py-2.5 text-sm text-white placeholder-white/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none"
        />
      </div>
    </div>

    <div
      v-if="!filteredResources.length"
      class="mt-10 border border-dashed border-white/20 bg-surface p-10 text-center font-mono text-xs text-gray-text"
    >
      No public resources match "{{ query }}".
    </div>

    <div
      v-else
      class="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-white/10"
    >
      <a
        v-for="item in filteredResources"
        :key="item.id"
        :href="item.url"
        target="_blank"
        rel="noopener noreferrer"
        class="group border-r border-b border-white/10 bg-black p-7 transition-colors hover:bg-surface"
      >
        <div class="flex items-center justify-between gap-2 font-mono text-[10px] tracking-widest">
          <span class="uppercase text-primary">{{ item.category }}</span>
          <span class="text-gray-text group-hover:text-primary">↗</span>
        </div>
        <h2 class="mt-3 text-xl font-bold text-white group-hover:text-primary transition-colors">
          {{ item.title }}
        </h2>
        <p class="mt-2 text-sm text-gray-text leading-relaxed">{{ item.description }}</p>
        <div class="mt-5 flex flex-wrap gap-1.5">
          <span
            v-for="tag in item.tags"
            :key="tag"
            class="border border-white/15 px-2 py-0.5 font-mono text-[10px] uppercase text-white/75"
          >
            {{ tag }}
          </span>
        </div>
      </a>
    </div>
  </div>
</template>
