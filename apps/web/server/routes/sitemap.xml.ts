export default defineEventHandler(() => {
  const baseUrl = 'https://bytesbit.tech'
  const routes = [
    '',
    '/about',
    '/members',
    '/resources',
    '/writeups',
    '/stats',
    '/events',
    '/contact'
  ]
  const lastmod = new Date().toISOString().split('T')[0]

  const urls = routes
    .map(
      (route) =>
        `  <url>\n    <loc>${baseUrl}${route || '/'}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${route === '' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  })
})
