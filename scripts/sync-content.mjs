import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { marked } from 'marked'
import hljs from 'highlight.js'

const ROOT_DIR = process.cwd()
const DEFAULT_LOCAL_VAULT = 'D:\\Note\\CTF-Guide'
const CI_VAULT = path.join(ROOT_DIR, '.content-sync', 'ctf-roadmap')
const OUTPUT_DIR = path.join(ROOT_DIR, 'shared', 'data', 'generated')
const ROADMAP_REPO_URL = 'https://github.com/team-bytesbit/ctf-roadmap'

const SECTION_LABELS = {
  '00-home': { order: 0, title: 'Overview', titleBn: 'সূচিপত্র (Home)' },
  '01-introduction': { order: 1, title: 'Introduction', titleBn: '০১ · ভূমিকা' },
  '02-team': { order: 2, title: 'Team', titleBn: '০২ · টিম' },
  '03-getting-started': { order: 3, title: 'Getting Started', titleBn: '০৩ · শুরু করা' },
  '04-fundamentals': { order: 4, title: 'Fundamentals', titleBn: '০৪ · ফাউন্ডেশন' },
  '05-core-topics': { order: 5, title: 'Core Topics', titleBn: '০৫ · কোর টপিক' },
  '06-ctf-styles': { order: 6, title: 'CTF Styles', titleBn: '০৬ · CTF স্টাইল' },
  '07-advanced-topics': { order: 7, title: 'Advanced Topics', titleBn: '০৭ · অ্যাডভান্সড টপিক' },
  '08-strategy': { order: 8, title: 'Strategy', titleBn: '০৮ · স্ট্র্যাটেজি' },
  '09-resources': { order: 9, title: 'Resources', titleBn: '০৯ · রিসোর্স' },
  '10-templates': { order: 10, title: 'Templates', titleBn: '১০ · টেমপ্লেট' }
}

const CALLOUT_META = {
  tip: { icon: '💡', defaultTitle: 'Tip' },
  note: { icon: '📝', defaultTitle: 'Note' },
  info: { icon: 'ℹ️', defaultTitle: 'Info' },
  warning: { icon: '⚠️', defaultTitle: 'Warning' },
  caution: { icon: '🚨', defaultTitle: 'Caution' },
  important: { icon: '❗', defaultTitle: 'Important' }
}

function resolveVaultDir() {
  if (process.env.CTF_GUIDE_DIR && fs.existsSync(process.env.CTF_GUIDE_DIR)) {
    return process.env.CTF_GUIDE_DIR
  }
  if (fs.existsSync(DEFAULT_LOCAL_VAULT)) {
    return DEFAULT_LOCAL_VAULT
  }
  if (fs.existsSync(CI_VAULT)) {
    return CI_VAULT
  }
  return null
}

function slugifySegment(str) {
  return str
    .toLowerCase()
    .replace(/\.md$/i, '')
    .replace(/[^a-z0-9\u0980-\u09FF-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function walkMarkdownFiles(dir, baseDir = dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkMarkdownFiles(fullPath, baseDir, results)
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      const relPath = path.relative(baseDir, fullPath).replaceAll('\\', '/')
      if (relPath.toLowerCase() === 'readme.md') continue
      results.push({ fullPath, relPath })
    }
  }
  return results
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function transformObsidianCallouts(md) {
  const lines = md.split(/\r?\n/)
  const out = []
  let i = 0

  while (i < lines.length) {
    const match = lines[i].match(/^>\s*\[!([a-z]+)\][+-]?[ \t]*(.*)$/i)
    if (match) {
      const type = match[1].toLowerCase()
      const meta = CALLOUT_META[type] || { icon: '📌', defaultTitle: type }
      const title = (match[2] || '').trim() || meta.defaultTitle
      const bodyLines = []
      i++
      while (i < lines.length && lines[i].startsWith('>')) {
        bodyLines.push(lines[i].replace(/^>\s?/, ''))
        i++
      }
      const renderedBody = marked.parse(bodyLines.join('\n'))
      out.push(
        `\n<div class="ctf-callout ctf-callout-${escapeHtml(type)}">` +
          `<div class="ctf-callout-title"><span>${meta.icon}</span><span>${escapeHtml(title)}</span></div>` +
          `<div class="ctf-callout-body">${renderedBody}</div>` +
          `</div>\n`
      )
      continue
    }
    out.push(lines[i])
    i++
  }

  return out.join('\n')
}

function transformWikiLinks(md, nameToSlug) {
  // Handle Obsidian embeds like ![[image.png]] gracefully
  const withoutBrokenEmbeds = md.replace(/!\[\[([^\]]+)\]\]/g, (_m, target) => {
    return `<span class="wikilink-missing" title="Asset not synced: ${escapeHtml(target)}">[${escapeHtml(target)}]</span>`
  })

  // Handle [[Target|Label]] and [[Target]]
  return withoutBrokenEmbeds.replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
    (_m, rawTarget, alias) => {
      const [targetPart, hashPart] = rawTarget.split('#')
      const key = targetPart.trim().toLowerCase().replace(/\.md$/i, '')
      const slug = nameToSlug.get(key)
      const label = (alias || targetPart).trim()

      if (!slug) {
        return `<span class="wikilink-missing" title="Unresolved note: ${escapeHtml(rawTarget)}">${escapeHtml(label)}</span>`
      }
      const anchor = hashPart ? `#${slugifySegment(hashPart)}` : ''
      return `[${label}](/guide/${slug}${anchor})`
    }
  )
}

function buildRenderer(toc) {
  const renderer = new marked.Renderer()

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens)
    const plain = text.replace(/<[^>]+>/g, '').trim()
    const id = slugifySegment(plain) || `section-${toc.length + 1}`
    if (depth === 2 || depth === 3) {
      toc.push({ depth, id, text: plain })
    }
    return `<h${depth} id="${id}">${text}</h${depth}>\n`
  }

  renderer.code = function ({ text, lang }) {
    const language = lang && hljs.getLanguage(lang) ? lang : null
    const highlighted = language ? hljs.highlight(text, { language }).value : escapeHtml(text)
    const langLabel = lang
      ? `<span class="text-[11px] uppercase tracking-wider text-slate-500">${escapeHtml(lang)}</span>`
      : ''
    return (
      `<div class="relative group my-4">` +
      (langLabel ? `<div class="absolute right-3 top-2.5 select-none">${langLabel}</div>` : '') +
      `<pre><code class="hljs${language ? ` language-${escapeHtml(language)}` : ''}">${highlighted}</code></pre>` +
      `</div>\n`
    )
  }

  renderer.table = function (token) {
    const defaultHtml = marked.Renderer.prototype.table.call(this, token)
    return `<div class="table-wrapper">${defaultHtml}</div>\n`
  }

  return renderer
}

function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  const vaultDir = resolveVaultDir()

  if (!vaultDir) {
    console.warn('[sync] No CTF-Guide directory found. Writing empty placeholder data.')
    const emptyMeta = {
      syncedAt: new Date().toISOString(),
      source: 'none',
      totalFiles: 0,
      totalWikiLinks: 0,
      sections: []
    }
    fs.writeFileSync(path.join(OUTPUT_DIR, 'guide-index.json'), JSON.stringify(emptyMeta, null, 2))
    fs.writeFileSync(path.join(OUTPUT_DIR, 'guide-pages.json'), JSON.stringify({}, null, 2))
    fs.writeFileSync(path.join(OUTPUT_DIR, 'search-index.json'), JSON.stringify([], null, 2))
    return
  }

  const files = walkMarkdownFiles(vaultDir).sort((a, b) => a.relPath.localeCompare(b.relPath))
  const nameToSlug = new Map()

  const prepared = files.map((file) => {
    const raw = fs.readFileSync(file.fullPath, 'utf8')
    const { data, content } = matter(raw)
    const parts = file.relPath.split('/')
    const slugParts = parts.map((p) => slugifySegment(p))
    const slug = slugParts.join('/')
    const baseName = path.basename(file.relPath, '.md')
    const sectionKey = slugParts.length > 1 ? slugParts[0] : '00-home'

    // Register lookup keys for Obsidian [[WikiLinks]]
    nameToSlug.set(baseName.toLowerCase(), slug)
    nameToSlug.set(file.relPath.toLowerCase().replace(/\.md$/i, ''), slug)

    const h1Match = content.match(/^#[ \t]+(.+)$/m)
    const title = data.title || (h1Match ? h1Match[1].trim() : baseName.replaceAll('-', ' '))
    const tags = Array.isArray(data.tags) ? data.tags.map(String) : []

    return {
      ...file,
      slug,
      sectionKey,
      title,
      tags,
      frontmatter: data,
      rawContent: content
    }
  })

  let totalWikiLinks = 0
  const pages = {}
  const sectionsMap = new Map()
  const searchIndex = []

  prepared.forEach((doc, idx) => {
    const wikiMatches = doc.rawContent.match(/\[\[[^\]]+\]\]/g)
    totalWikiLinks += wikiMatches ? wikiMatches.length : 0

    // Transform Obsidian syntax before Marked parses
    let md = transformWikiLinks(doc.rawContent, nameToSlug)
    md = transformObsidianCallouts(md)

    const toc = []
    const renderer = buildRenderer(toc)
    const html = marked.parse(md, { renderer, gfm: true, breaks: false })

    const plainText = stripMarkdown(doc.rawContent)
    const wordCount = plainText ? plainText.split(/\s+/).length : 0
    const readingMinutes = Math.max(1, Math.round(wordCount / 180))

    const prevDoc = idx > 0 ? prepared[idx - 1] : null
    const nextDoc = idx < prepared.length - 1 ? prepared[idx + 1] : null

    const sectionMeta = SECTION_LABELS[doc.sectionKey] || {
      order: 99,
      title: doc.sectionKey,
      titleBn: doc.sectionKey
    }

    pages[doc.slug] = {
      slug: doc.slug,
      title: doc.title,
      sectionKey: doc.sectionKey,
      sectionTitle: sectionMeta.title,
      sectionTitleBn: sectionMeta.titleBn,
      tags: doc.tags,
      readingMinutes,
      wordCount,
      relPath: doc.relPath,
      editUrl: `${ROADMAP_REPO_URL}/blob/main/${doc.relPath}`,
      toc,
      html,
      prev: prevDoc ? { slug: prevDoc.slug, title: prevDoc.title } : null,
      next: nextDoc ? { slug: nextDoc.slug, title: nextDoc.title } : null
    }

    if (!sectionsMap.has(doc.sectionKey)) {
      sectionsMap.set(doc.sectionKey, {
        key: doc.sectionKey,
        order: sectionMeta.order,
        title: sectionMeta.title,
        titleBn: sectionMeta.titleBn,
        items: []
      })
    }
    sectionsMap.get(doc.sectionKey).items.push({
      slug: doc.slug,
      title: doc.title,
      tags: doc.tags,
      readingMinutes
    })

    searchIndex.push({
      slug: doc.slug,
      title: doc.title,
      section: sectionMeta.titleBn,
      tags: doc.tags,
      excerpt: plainText.slice(0, 220),
      content: plainText.slice(0, 4000)
    })
  })

  const sections = [...sectionsMap.values()].sort((a, b) => a.order - b.order)

  const indexPayload = {
    syncedAt: new Date().toISOString(),
    source: path.basename(vaultDir),
    totalFiles: prepared.length,
    totalWikiLinks,
    sections
  }

  fs.writeFileSync(path.join(OUTPUT_DIR, 'guide-index.json'), JSON.stringify(indexPayload, null, 2))
  fs.writeFileSync(path.join(OUTPUT_DIR, 'guide-pages.json'), JSON.stringify(pages))
  fs.writeFileSync(path.join(OUTPUT_DIR, 'search-index.json'), JSON.stringify(searchIndex))

  console.log(
    `[sync] Synced ${prepared.length} Markdown files (${totalWikiLinks} WikiLinks) from "${vaultDir}" -> data/generated/`
  )
}

main()
