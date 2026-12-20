export default defineNuxtConfig({
  compatibilityDate: '2025-03-01',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss', '@nuxt/eslint'],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'bn' },
      title: 'Bit Bytes — Bangladesh CTF Team',
      titleTemplate: '%s · Bit Bytes (bytesbit.tech)',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Bit Bytes (CTFtime #457983) — A Bangladesh CTF team learning systematically, sharing Bangla CTF guides, writeups, and cybersecurity resources.'
        },
        { name: 'theme-color', content: '#090d16' },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Bit Bytes' },
        { property: 'og:url', content: 'https://bytesbit.tech' }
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
          href: 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap'
        }
      ]
    }
  },

  nitro: {
    preset: 'cloudflare-pages',
    prerender: {
      crawlLinks: true,
      routes: ['/']
    }
  },

  runtimeConfig: {
    public: {
      siteUrl: 'https://bytesbit.tech',
      ctftimeTeamId: '457983',
      githubOrg: 'https://github.com/team-bytesbit',
      roadmapRepo: 'https://github.com/team-bytesbit/ctf-roadmap'
    }
  }
})
