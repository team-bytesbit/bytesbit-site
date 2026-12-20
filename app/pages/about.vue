<script setup lang="ts">
import team from '~~/shared/data/team.json'

useHead({
  title: 'About & Ethics'
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6">
    <div class="font-mono text-xs uppercase tracking-wider text-cyan-400">Mission & Ethics</div>
    <h1 class="mt-2 text-3xl font-bold text-white sm:text-4xl">About {{ team.name }}</h1>

    <div class="mt-6 space-y-6 text-slate-300 leading-relaxed">
      <p>
        <strong>{{ team.name }}</strong> (alias <code class="text-cyan-300">{{ team.alias }}</code>,
        CTFtime
        <a
          :href="team.ctftimeUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="text-cyan-300 hover:underline"
          >#{{ team.ctftimeId }}</a
        >) is a Bangladesh-based Capture The Flag team focused on structured learning, collaborative
        problem-solving, and clear Bengali technical documentation.
      </p>

      <div class="ctf-callout ctf-callout-warning">
        <div class="ctf-callout-title"><span>⚠️</span><span>Ethics & Legal Disclaimer</span></div>
        <div class="ctf-callout-body">
          <p>
            All guides, tools, commands, and future writeups published on
            <strong>{{ team.domain }}</strong> are strictly for
            <strong>educational purposes</strong>, authorized <strong>CTF competitions</strong>, and
            legal <strong>Bug Bounty / lab environments</strong>. Testing systems without explicit
            permission is illegal and prohibited.
          </p>
        </div>
      </div>

      <section class="rounded-xl border border-border bg-surface p-6">
        <h2 class="text-lg font-bold text-white">Links & Contact</h2>
        <ul class="mt-3 space-y-2 text-sm">
          <li>
            Domain: <span class="font-mono text-cyan-300">https://{{ team.domain }}</span>
          </li>
          <li>
            Email: <span class="font-mono text-cyan-300">{{ team.email }}</span>
          </li>
          <li>
            CTFtime:
            <a
              :href="team.ctftimeUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="font-mono text-cyan-300 hover:underline"
            >
              {{ team.ctftimeUrl }}
            </a>
          </li>
          <li>
            GitHub:
            <a
              :href="team.githubOrg"
              target="_blank"
              rel="noopener noreferrer"
              class="font-mono text-cyan-300 hover:underline"
            >
              {{ team.githubOrg }}
            </a>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
