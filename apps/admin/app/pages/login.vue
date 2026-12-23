<script setup lang="ts">
const { login, fetchAdmin, loading } = useAdminAuth()

const username = ref('')
const password = ref('')
const errorMsg = ref('')

onMounted(async () => {
  const existing = await fetchAdmin()
  if (existing) await navigateTo('/')
})

async function onSubmit() {
  errorMsg.value = ''
  const res = await login(username.value, password.value)
  if (!res.ok) {
    errorMsg.value = res.error || 'Access denied.'
    return
  }
  await navigateTo('/')
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-6">
    <div class="w-full max-w-md border border-white/15 bg-surface p-8 sm:p-10">
      <div class="w-12 h-[2px] bg-primary mb-6" />
      <div class="font-mono text-[11px] tracking-[0.25em] uppercase text-primary">
        // ADMIN CONSOLE
      </div>
      <h1 class="mt-2 text-3xl font-bold tracking-tight text-white">BIT BYTES ADMIN</h1>
      <p class="mt-2 text-sm text-gray-text">
        Role-gated console for user management, session revocation, vault sync status, and audit
        logs.
      </p>

      <form class="mt-8 space-y-5" @submit.prevent="onSubmit">
        <div>
          <label
            for="admin-username"
            class="block font-mono text-[11px] tracking-[0.2em] uppercase text-gray-text mb-2"
          >
            Admin Username
          </label>
          <input
            id="admin-username"
            v-model="username"
            name="username"
            type="text"
            autocomplete="username"
            spellcheck="false"
            required
            class="w-full border border-white/20 bg-black px-4 py-3 text-sm text-white focus-visible:border-primary focus-visible:outline-none"
          />
        </div>

        <div>
          <label
            for="admin-password"
            class="block font-mono text-[11px] tracking-[0.2em] uppercase text-gray-text mb-2"
          >
            Password
          </label>
          <input
            id="admin-password"
            v-model="password"
            name="password"
            type="password"
            autocomplete="current-password"
            required
            class="w-full border border-white/20 bg-black px-4 py-3 text-sm text-white focus-visible:border-primary focus-visible:outline-none"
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
          class="w-full border border-primary bg-primary px-6 py-3.5 text-xs font-bold tracking-[0.25em] uppercase text-black transition-colors hover:bg-transparent hover:text-primary disabled:opacity-50"
        >
          {{ loading ? 'VERIFYING…' : 'SIGN IN' }}
        </button>
      </form>
    </div>
  </div>
</template>
