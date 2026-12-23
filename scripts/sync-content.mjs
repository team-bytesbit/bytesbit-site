import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { marked } from 'marked'
import hljs from 'highlight.js'
import sanitizeHtml from 'sanitize-html'

const ROOT_DIR = process.cwd()
const DEFAULT_LOCAL_VAULT = 'D:\\Note\\CTF-Guide'
const CI_VAULT = path.join(ROOT_DIR, '.content-sync', 'ctf-roadmap')
// IMPORTANT: Compiled private notes go to `.private-vault/` (gitignored, NEVER bundled in dist/)
const OUTPUT_DIR = path.join(ROOT_DIR, '.private-vault')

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
  tip: { icon: 'TIP', defaultTitle: 'Tip' },
  note: { icon: 'NOTE', defaultTitle: 'Note' },
  info: { icon: 'INFO', defaultTitle: 'Info' },
  warning: { icon: 'WARN', defaultTitle: 'Warning' },
  caution: { icon: 'ALERT', defaultTitle: 'Caution' },
  important: { icon: 'IMP', defaultTitle: 'Important' }
}

function sanitizeCompiledHtml(dirty) {
  return sanitizeHtml(dirty, {
    allowedTags: [
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      'p',
      'br',
      'hr',
      'blockquote',
      'pre',
      'code',
      'ul',
      'ol',
      'li',
      'strong',
      'b',
      'em',
      'i',
      'del',
      's',
      'u',
      'a',
      'img',
      'table',
      'thead',
      'tbody',
      'tfoot',
      'tr',
      'th',
      'td',
      'div',
      'span',
      'input'
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
      h1: ['id'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id'],
      h5: ['id'],
      h6: ['id'],
      div: ['class'],
      span: ['class', 'title'],
      code: ['class'],
      th: ['align'],
      td: ['align'],
      input: ['type', 'checked', 'disabled']
    },
    allowedClasses: {
      div: [
        'ctf-callout',
        'ctf-callout-tip',
        'ctf-callout-note',
        'ctf-callout-info',
        'ctf-callout-warning',
        'ctf-callout-caution',
        'ctf-callout-important',
        'ctf-callout-title',
        'ctf-callout-body',
        'table-wrapper',
        'relative',
        'my-5',
        'absolute',
        'right-3',
        'top-2.5',
        'select-none'
      ],
      span: [
        'ctf-callout-badge',
        'wikilink-missing',
        'text-[10px]',
        'font-mono',
        'uppercase',
        'tracking-[0.2em]',
        'text-zinc-500',
        /^hljs(-[a-z0-9_-]+)?$/i
      ],
      code: [/^hljs(-[a-z0-9_-]+)?$/i, /^language-[a-z0-9_+-]+$/i]
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      a: ['http', 'https', 'mailto'],
      img: ['http', 'https']
    },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    enforceHtmlBoundary: true,
    transformTags: {
      input: (_tag, attribs) => {
        if ((attribs.type || '').toLowerCase() !== 'checkbox') {
          return { tagName: 'span', attribs: {} }
        }
        const safe = { type: 'checkbox', disabled: 'disabled' }
        if (attribs.checked !== undefined) safe.checked = 'checked'
        return { tagName: 'input', attribs: safe }
      },
      a: (_tag, attribs) => {
        const href = (attribs.href || '').trim()
        const safe = { href }
        if (attribs.title) safe.title = attribs.title
        if (/^https?:\/\//i.test(href)) {
          safe.target = '_blank'
          safe.rel = 'noopener noreferrer nofollow'
        }
        return { tagName: 'a', attribs: safe }
      }
    }
  })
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
      const meta = CALLOUT_META[type] || { icon: 'NOTE', defaultTitle: type }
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
          `<div class="ctf-callout-title"><span class="ctf-callout-badge">${meta.icon}</span><span>${escapeHtml(title)}</span></div>` +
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
  const withoutBrokenEmbeds = md.replace(/!\[\[([^\]]+)\]\]/g, (_m, target) => {
    return `<span class="wikilink-missing" title="Asset not synced: ${escapeHtml(target)}">[${escapeHtml(target)}]</span>`
  })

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
      return `[${label}](/vault/${slug}${anchor})`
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
      ? `<span class="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500">${escapeHtml(lang)}</span>`
      : ''
    return (
      `<div class="relative my-5">` +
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
  const vaultDir = resolveVaultDir()
  if (!vaultDir) {
    console.error('[vault-build] No CTF-Guide directory found. Set CTF_GUIDE_DIR.')
    process.exit(1)
  }

  // Clean previous build output so deleted notes don't linger in .private-vault/notes/
  fs.rmSync(OUTPUT_DIR, { recursive: true, force: true })
  fs.mkdirSync(path.join(OUTPUT_DIR, 'notes'), { recursive: true })

  const files = walkMarkdownFiles(vaultDir).sort((a, b) => a.relPath.localeCompare(b.relPath))
  const nameToSlug = new Map()
  const seenSlugs = new Set()

  const prepared = files.map((file) => {
    const raw = fs.readFileSync(file.fullPath, 'utf8')
    const { data, content } = matter(raw)
    const parts = file.relPath.split('/')
    const slugParts = parts.map((p) => slugifySegment(p))
    const slug = slugParts.join('/')
    if (seenSlugs.has(slug)) {
      console.error(`[vault-build] Duplicate slug detected: "${slug}" (${file.relPath})`)
      process.exit(1)
    }
    seenSlugs.add(slug)

    const baseName = path.basename(file.relPath, '.md')
    const sectionKey = slugParts.length > 1 ? slugParts[0] : '00-home'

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
      rawContent: content
    }
  })

  const bundleNotes = []

  prepared.forEach((doc, idx) => {
    let md = transformWikiLinks(doc.rawContent, nameToSlug)
    md = transformObsidianCallouts(md)

    const toc = []
    const renderer = buildRenderer(toc)
    const rawHtml = marked.parse(md, { renderer, gfm: true, breaks: false })
    // Sanitize final HTML strictly before saving (defense-in-depth #1)
    const html = sanitizeCompiledHtml(rawHtml)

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

    const notePayload = {
      slug: doc.slug,
      title: doc.title,
      sectionKey: doc.sectionKey,
      sectionTitle: sectionMeta.title,
      sectionTitleBn: sectionMeta.titleBn,
      sortOrder: sectionMeta.order,
      tags: doc.tags,
      excerpt: plainText.slice(0, 220),
      readingMinutes,
      wordCount,
      relPath: doc.relPath,
      toc,
      html,
      prev: prevDoc ? { slug: prevDoc.slug, title: prevDoc.title } : null,
      next: nextDoc ? { slug: nextDoc.slug, title: nextDoc.title } : null
    }

    const noteFile = path.join(OUTPUT_DIR, 'notes', `${doc.slug.replaceAll('/', '__')}.json`)
    fs.writeFileSync(noteFile, JSON.stringify(notePayload))
    bundleNotes.push(notePayload)
  })

  const manifestHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(bundleNotes.map((n) => ({ slug: n.slug, htmlLen: n.html.length }))))
    .digest('hex')

  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'bundle.json'),
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      source: path.basename(vaultDir),
      manifestHash,
      totalNotes: bundleNotes.length,
      notes: bundleNotes
    })
  )

  console.log(
    `[vault-build] Compiled & sanitized ${bundleNotes.length} PRIVATE notes (manifest ${manifestHash.slice(0, 12)}) -> .private-vault/`
  )
}

main()
