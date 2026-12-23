export default defineNuxtConfig({
  compatibilityDate: '2026-12-23',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss'],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'BIT BYTES — CTF Team',
      titleTemplate: '%s · BIT BYTES',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Bit Bytes (CTFtime #457983) — A Bangladesh Capture The Flag team. We learn, compete, and grow together one challenge at a time.'
        },
        { name: 'theme-color', content: '#000000' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'BIT BYTES' },
        { property: 'og:url', content: 'https://bytesbit.tech' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'BIT BYTES — CTF Team' },
        {
          name: 'twitter:description',
          content:
            'Bangladesh Capture The Flag team (CTFtime #457983). Learn, compete, and document responsibly.'
        }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: ''
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap'
        }
      ]
    }
  },

  routeRules: {
    '/vault': { ssr: false, prerender: false },
    '/vault/**': { ssr: false, prerender: false },
    '/login': { ssr: false, prerender: false }
  },

  nitro: {
    preset: 'cloudflare-pages',
    devProxy: {
      '/api': {
        target: 'http://127.0.0.1:8787/api',
        changeOrigin: true
      }
    },
    prerender: {
      crawlLinks: false,
      routes: [
        '/',
        '/about',
        '/members',
        '/resources',
        '/writeups',
        '/stats',
        '/events',
        '/contact'
      ]
    }
  },

  runtimeConfig: {
    public: {
      siteUrl: 'https://bytesbit.tech',
      apiBase: process.env.NUXT_PUBLIC_API_BASE || '',
      ctftimeTeamId: '457983',
      githubOrg: 'https://github.com/team-bytesbit'
    }
  }
})
