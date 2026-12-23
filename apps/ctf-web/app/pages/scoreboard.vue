<template>
  <div class="max-w-7xl mx-auto px-6 py-20">
    <div class="w-12 h-[2px] bg-primary mb-5" />
    <h1 class="text-3xl sm:text-5xl font-bold text-white">
      SCOREBOARD<span class="text-primary">.</span>
    </h1>
    <div class="mt-10 border border-dashed border-white/20 bg-surface p-10 text-center">
      <p class="font-mono text-xs text-gray-text">
        Live standings will render from <code>GET /api/ctf/competitions/:slug/scoreboard</code> once
        competitions launch.
      </p>
    </div>
  </div>
</template>
