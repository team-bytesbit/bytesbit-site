<script setup lang="ts">
useHead({
  title: 'Vault Login',
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
})

const route = useRoute()
const { login, fetchMe, loading } = useAuth()

const username = ref('')
const password = ref('')
const errorMsg = ref('')

onMounted(async () => {
  const existing = await fetchMe()
  if (existing) {
    const dest = typeof route.query.redirect === 'string' ? route.query.redirect : '/vault'
    await navigateTo(dest)
  }
})

async function onSubmit() {
  errorMsg.value = ''
  const result = await login(username.value, password.value)
  if (!result.ok) {
    errorMsg.value = result.error || 'Access denied.'
    return
  }
  const dest =
    typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/vault')
      ? route.query.redirect
      : '/vault'
  await navigateTo(dest)
}
</script>

<template>
  <div
    class="relative min-h-[calc(100vh-4rem)] flex items-center justify-center px-6 py-20 overflow-hidden"
  >
    <div class="absolute inset-0 bg-tactical-grid opacity-50" />

    <div class="relative z-10 w-full max-w-md border border-white/15 bg-black p-8 sm:p-10">
      <div class="w-12 h-[2px] bg-primary mb-6" />
      <div class="font-mono text-[11px] tracking-[0.25em] uppercase text-primary">
        // RESTRICTED ACCESS
      </div>
      <h1 class="mt-2 text-3xl font-bold tracking-tight text-white">PRIVATE VAULT</h1>
      <p class="mt-2 text-sm text-gray-text leading-relaxed">
        Bit Bytes internal Obsidian notes and docs are private. Sign in with your provisioned team
        account to continue.
      </p>

      <form class="mt-8 space-y-5" @submit.prevent="onSubmit">
        <div>
          <label
            for="username"
            class="block font-mono text-[11px] tracking-[0.2em] uppercase text-gray-text mb-2"
          >
            Username
          </label>
          <input
            id="username"
            v-model="username"
            name="username"
            type="text"
            autocomplete="username"
            spellcheck="false"
            required
            placeholder="shahjabir"
            class="w-full border border-white/20 bg-surface px-4 py-3 text-sm text-white placeholder-white/25 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none"
          />
        </div>

        <div>
          <label
            for="password"
            class="block font-mono text-[11px] tracking-[0.2em] uppercase text-gray-text mb-2"
          >
            Password
          </label>
          <input
            id="password"
            v-model="password"
            name="password"
            type="password"
            autocomplete="current-password"
            required
            placeholder="••••••••••••"
            class="w-full border border-white/20 bg-surface px-4 py-3 text-sm text-white placeholder-white/25 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary focus-visible:outline-none"
          />
        </div>

        <div
          v-if="errorMsg"
          role="alert"
          aria-live="polite"
          class="border border-primary/60 bg-primary/10 px-4 py-3 text-xs font-mono text-white"
        >
          [DENIED] {{ errorMsg }}
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="btn-tactical w-full text-xs font-bold tracking-[0.25em] uppercase border border-primary bg-primary text-black px-6 py-3.5 hover:bg-transparent hover:text-primary disabled:opacity-50"
        >
          {{ loading ? 'VERIFYING…' : 'AUTHENTICATE' }}
        </button>
      </form>

      <div
        class="mt-6 pt-5 border-t border-white/10 text-[11px] font-mono text-gray-text leading-relaxed"
      >
        Sessions are stored hashed in Cloudflare KV and verified against PBKDF2-SHA256 credentials
        in D1. No public registration.
      </div>
    </div>
  </div>
</template>
