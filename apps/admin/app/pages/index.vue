<script setup lang="ts">
import type { AdminUserRecord, AuditLogEntry, VaultSnapshotRecord } from '@bytesbit/types'

definePageMeta({
  middleware: ['admin']
})

const { client, user, logout } = useAdminAuth()

const users = ref<AdminUserRecord[]>([])
const snapshots = ref<VaultSnapshotRecord[]>([])
const logs = ref<AuditLogEntry[]>([])
const activeSnapshotId = ref('')
const activeNotes = ref(0)
const errorMsg = ref('')
const loading = ref(true)

async function loadAll() {
  loading.value = true
  errorMsg.value = ''
  try {
    const [uRes, sRes, aRes] = await Promise.all([
      client.adminUsers(),
      client.adminSyncStatus(),
      client.adminAudit()
    ])
    if (uRes.data.ok) users.value = uRes.data.users || []
    if (sRes.data.ok) {
      activeSnapshotId.value = sRes.data.activeSnapshotId || ''
      activeNotes.value = sRes.data.activeNotes || 0
      snapshots.value = sRes.data.snapshots || []
    }
    if (aRes.data.ok) logs.value = aRes.data.logs || []
  } catch {
    errorMsg.value = 'Unable to load admin data from @bytesbit/api.'
  } finally {
    loading.value = false
  }
}

async function toggleActive(u: AdminUserRecord) {
  await client.adminSetUserStatus(u.id, !u.isActive)
  await loadAll()
}

async function toggleRole(u: AdminUserRecord) {
  await client.adminSetUserRole(u.id, u.role === 'admin' ? 'member' : 'admin')
  await loadAll()
}

async function revokeSessions(u: AdminUserRecord) {
  await client.revokeAll(u.id)
  await loadAll()
}

onMounted(loadAll)
</script>

<template>
  <div class="max-w-7xl mx-auto px-6 py-12">
    <header
      class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-8 border-b border-white/10"
    >
      <div>
        <div class="font-mono text-xs tracking-[0.25em] uppercase text-primary">
          // ADMIN.BYTESBIT.TECH
        </div>
        <h1 class="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">CONTROL PANEL</h1>
        <p class="mt-1 font-mono text-xs text-gray-text">
          Signed in as <span class="text-white">{{ user?.username }}</span> ({{ user?.role }})
        </p>
      </div>
      <div class="flex gap-3">
        <button
          type="button"
          class="border border-white/20 px-4 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-primary hover:text-primary"
          @click="loadAll"
        >
          REFRESH
        </button>
        <button
          type="button"
          class="border border-primary px-4 py-2 font-mono text-xs uppercase tracking-widest text-primary hover:bg-primary hover:text-black"
          @click="logout"
        >
          SIGN OUT
        </button>
      </div>
    </header>

    <div
      v-if="errorMsg"
      role="alert"
      class="mt-6 border border-primary/60 bg-primary/10 px-4 py-3 font-mono text-xs text-white"
    >
      {{ errorMsg }}
    </div>

    <!-- Overview KPIs -->
    <section class="mt-8 grid grid-cols-1 md:grid-cols-3 border-t border-l border-white/10">
      <div class="border-r border-b border-white/10 bg-surface p-6">
        <div class="font-mono text-[10px] tracking-[0.2em] uppercase text-gray-text">
          Vault Users
        </div>
        <div class="mt-2 font-mono text-3xl font-bold text-white">{{ users.length }}</div>
      </div>
      <div class="border-r border-b border-white/10 bg-surface p-6">
        <div class="font-mono text-[10px] tracking-[0.2em] uppercase text-gray-text">
          Active Vault Notes
        </div>
        <div class="mt-2 font-mono text-3xl font-bold text-primary">{{ activeNotes }}</div>
      </div>
      <div class="border-r border-b border-white/10 bg-surface p-6">
        <div class="font-mono text-[10px] tracking-[0.2em] uppercase text-gray-text">
          Active Snapshot
        </div>
        <div class="mt-2 font-mono text-xs text-white truncate">
          {{ activeSnapshotId || 'None published yet' }}
        </div>
      </div>
    </section>

    <!-- Users Table -->
    <section class="mt-12">
      <h2 class="text-xl font-bold uppercase tracking-tight text-white">Team Accounts</h2>
      <div class="mt-4 overflow-x-auto border border-white/10">
        <table class="w-full text-left text-xs">
          <thead
            class="bg-surface font-mono uppercase tracking-wider text-gray-text border-b border-white/10"
          >
            <tr>
              <th class="px-4 py-3">Username</th>
              <th class="px-4 py-3">Role</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Hash Algo</th>
              <th class="px-4 py-3">Session v.</th>
              <th class="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10">
            <tr v-for="u in users" :key="u.id">
              <td class="px-4 py-3 font-mono text-white">{{ u.username }}</td>
              <td class="px-4 py-3 font-mono uppercase text-primary">{{ u.role }}</td>
              <td class="px-4 py-3 font-mono">
                <span :class="u.isActive ? 'text-white' : 'text-gray-text'">
                  {{ u.isActive ? 'ACTIVE' : 'DISABLED' }}
                </span>
              </td>
              <td class="px-4 py-3 font-mono text-gray-text">{{ u.hashAlgo }}</td>
              <td class="px-4 py-3 font-mono text-gray-text">v{{ u.sessionVersion }}</td>
              <td class="px-4 py-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  class="border border-white/20 px-2 py-1 font-mono text-[10px] uppercase hover:border-primary"
                  @click="toggleActive(u)"
                >
                  {{ u.isActive ? 'Disable' : 'Enable' }}
                </button>
                <button
                  type="button"
                  class="border border-white/20 px-2 py-1 font-mono text-[10px] uppercase hover:border-primary"
                  @click="toggleRole(u)"
                >
                  Toggle Role
                </button>
                <button
                  type="button"
                  class="border border-primary/50 px-2 py-1 font-mono text-[10px] uppercase text-primary hover:bg-primary hover:text-black"
                  @click="revokeSessions(u)"
                >
                  Revoke Sessions
                </button>
              </td>
            </tr>
            <tr v-if="!loading && !users.length">
              <td colspan="6" class="px-4 py-6 text-center font-mono text-gray-text">
                No users found in D1.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Snapshots & Audit -->
    <div class="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
      <section>
        <h2 class="text-xl font-bold uppercase tracking-tight text-white">Recent Snapshots</h2>
        <div class="mt-4 border border-white/10 divide-y divide-white/10">
          <div
            v-for="s in snapshots"
            :key="s.id"
            class="p-4 flex items-center justify-between gap-4"
          >
            <div class="min-w-0">
              <div class="font-mono text-xs text-white truncate">{{ s.id }}</div>
              <div class="font-mono text-[10px] text-gray-text">
                {{ s.uploadedCount }}/{{ s.expectedCount }} notes · {{ s.createdAt }}
              </div>
            </div>
            <span
              class="shrink-0 border px-2 py-0.5 font-mono text-[10px] uppercase"
              :class="
                s.state === 'active'
                  ? 'border-primary text-primary'
                  : 'border-white/20 text-gray-text'
              "
            >
              {{ s.state }}
            </span>
          </div>
          <div v-if="!snapshots.length" class="p-6 font-mono text-xs text-gray-text text-center">
            No vault snapshots published yet.
          </div>
        </div>
      </section>

      <section>
        <h2 class="text-xl font-bold uppercase tracking-tight text-white">Audit Log</h2>
        <div class="mt-4 border border-white/10 divide-y divide-white/10 max-h-96 overflow-y-auto">
          <div v-for="entry in logs" :key="entry.id" class="p-3.5 text-xs">
            <div class="flex items-center justify-between font-mono">
              <span class="text-primary">{{ entry.action }}</span>
              <span class="text-[10px] text-gray-text">{{ entry.createdAt }}</span>
            </div>
            <div class="mt-1 font-mono text-[11px] text-white/75 truncate">
              {{ entry.target || '—' }}
            </div>
          </div>
          <div v-if="!logs.length" class="p-6 font-mono text-xs text-gray-text text-center">
            No audit events recorded yet.
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
