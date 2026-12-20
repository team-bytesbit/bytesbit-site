<template>
  <div
    class="min-h-screen flex flex-col bg-black text-foreground selection:bg-primary selection:text-black"
  >
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border focus:border-primary focus:bg-black focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:tracking-widest focus:text-white"
    >
      SKIP TO CONTENT
    </a>
    <SiteHeader />
    <main id="main-content" class="flex-1 pt-16">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
