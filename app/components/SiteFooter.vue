<script setup lang="ts">
import team from '~~/shared/data/team.json'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-white/10 bg-black">
    <div class="max-w-7xl mx-auto px-6 py-14">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <div>
          <div class="flex items-center gap-4 mb-4">
            <div class="w-10 h-[2px] bg-primary" />
            <span class="text-xs font-medium tracking-[0.3em] text-gray-text uppercase">
              Contact
            </span>
          </div>
          <h2 class="text-3xl font-bold tracking-tight text-white">GET IN TOUCH</h2>
          <p class="mt-3 max-w-md text-sm text-gray-text leading-relaxed">
            Interested in collaborating, competing together, or discussing CTFs? Reach out through
            our official channels.
          </p>
        </div>

        <div class="flex flex-wrap gap-3 md:justify-end">
          <a
            :href="team.githubOrg"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-tactical text-xs font-medium tracking-widest border border-white/20 px-4 py-2.5 text-white hover:border-primary hover:text-primary"
          >
            GITHUB
          </a>
          <a
            :href="team.ctftimeUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-tactical text-xs font-medium tracking-widest border border-white/20 px-4 py-2.5 text-white hover:border-primary hover:text-primary"
          >
            CTFTIME
          </a>
          <a
            :href="`mailto:${team.email}`"
            class="btn-tactical text-xs font-medium tracking-widest border border-primary text-primary px-4 py-2.5 hover:bg-primary hover:text-black"
          >
            EMAIL
          </a>
        </div>
      </div>

      <div
        class="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs tracking-widest text-gray-text uppercase"
      >
        <div class="flex items-center gap-3">
          <img src="/logo.svg" alt="Bit Bytes" width="24" height="24" class="h-6 w-6 shrink-0" />
          <span>
            <span class="text-primary font-bold">BIT BYTES</span>
            <span class="mx-2 text-white/20">|</span>
            <span>© {{ year }} {{ team.domain }}. ALL RIGHTS RESERVED.</span>
          </span>
        </div>
        <div class="font-mono text-[11px] text-white/40">
          {{ team.country }} · {{ team.timezone }}
        </div>
      </div>
    </div>
  </footer>
</template>
