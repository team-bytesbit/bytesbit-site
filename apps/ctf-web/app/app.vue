<template>
  <div class="min-h-screen flex flex-col bg-black text-foreground">
    <nav class="border-b border-white/10 bg-black/90">
      <div class="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <NuxtLink to="/" class="font-bold tracking-wider text-white">
          BIT <span class="text-primary">BYTES</span>
          <span class="ml-2 font-mono text-[10px] tracking-[0.2em] text-gray-text uppercase">
            CTF Arena
          </span>
        </NuxtLink>
        <div class="flex items-center gap-6 text-xs font-mono tracking-widest uppercase">
          <NuxtLink to="/" class="text-gray-text hover:text-primary">Events</NuxtLink>
          <NuxtLink to="/challenges" class="text-gray-text hover:text-primary">Challenges</NuxtLink>
          <NuxtLink to="/scoreboard" class="text-gray-text hover:text-primary">Scoreboard</NuxtLink>
          <NuxtLink to="/rules" class="text-gray-text hover:text-primary">Rules</NuxtLink>
        </div>
      </div>
    </nav>
    <main class="flex-1">
      <NuxtPage />
    </main>
    <footer
      class="border-t border-white/10 px-6 py-6 text-center font-mono text-[11px] text-gray-text"
    >
      CTF.BYTESBIT.TECH — Isolated Jeopardy CTF Platform Skeleton
    </footer>
  </div>
</template>
