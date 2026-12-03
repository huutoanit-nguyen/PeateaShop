import { resolveOrigin } from './_origin.js'

const STATIC_ROUTES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/shop', changefreq: 'daily', priority: '0.9' },
  { path: '/taobao', changefreq: 'weekly', priority: '0.8' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.3' },
  { path: '/terms', changefreq: 'monthly', priority: '0.3' },
]

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildFallbackXml(origin) {
  const urls = STATIC_ROUTES.map(
    (r) => `  <url>
    <loc>${escapeXml(origin + r.path)}</loc>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  ).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export default async function handler(req, res) {
  const origin = resolveOrigin(req)
  const apiBase = String(process.env.VITE_API_URL || process.env.API_URL || '').trim().replace(/\/+$/, '')

  if (apiBase.startsWith('http://') || apiBase.startsWith('https://')) {
    try {
      const upstreamUrl = `${apiBase}/sitemap.xml?baseUrl=${encodeURIComponent(origin)}`
      const response = await fetch(upstreamUrl, {
        headers: { Accept: 'application/xml, text/xml' },
        signal: AbortSignal.timeout(7000),
      })

      if (response.ok) {
        const xml = await response.text()
        if (xml.includes('<urlset')) {
          res.setHeader('Content-Type', 'application/xml; charset=utf-8')
          res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
          return res.status(200).send(xml)
        }
      }
    } catch {
      // Fallback to static routes when backend is cold-starting or unavailable
    }
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120')
  return res.status(200).send(buildFallbackXml(origin))
}
