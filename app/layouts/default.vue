<template>
  <div
    class="min-h-screen flex flex-col bg-black text-white selection:bg-primary selection:text-black"
  >
    <SiteHeader />
    <main class="flex-1 pt-16">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
