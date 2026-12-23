import sanitizeHtml from 'sanitize-html'

const ALLOWED_TAGS = [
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
]

const HLJS_CLASS_PATTERN = /^hljs(-[a-z0-9_-]+)?$/i
const LANG_CLASS_PATTERN = /^language-[a-z0-9_+-]+$/i

/**
 * Strict allowlist HTML sanitizer for compiled Obsidian Markdown notes.
 * Safe in both Node.js (build-time) and Cloudflare Workers (runtime).
 */
export function sanitizeVaultHtml(dirtyHtml: string): string {
  if (!dirtyHtml) return ''

  return sanitizeHtml(dirtyHtml, {
    allowedTags: ALLOWED_TAGS,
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
        HLJS_CLASS_PATTERN
      ],
      code: [HLJS_CLASS_PATTERN, LANG_CLASS_PATTERN]
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      a: ['http', 'https', 'mailto'],
      img: ['http', 'https']
    },
    allowedSchemesAppliedToAttributes: ['href', 'src'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    enforceHtmlBoundary: true,
    transformTags: {
      input: (_tagName, attribs) => {
        if ((attribs.type || '').toLowerCase() !== 'checkbox') {
          return { tagName: 'span', attribs: {} }
        }
        const safeAttribs: Record<string, string> = {
          type: 'checkbox',
          disabled: 'disabled'
        }
        if (attribs.checked !== undefined) {
          safeAttribs.checked = 'checked'
        }
        return { tagName: 'input', attribs: safeAttribs }
      },
      a: (_tagName, attribs) => {
        const href = (attribs.href || '').trim()
        const safeAttribs: Record<string, string> = { href }
        if (attribs.title) safeAttribs.title = attribs.title
        if (/^https?:\/\//i.test(href)) {
          safeAttribs.target = '_blank'
          safeAttribs.rel = 'noopener noreferrer nofollow'
        }
        return { tagName: 'a', attribs: safeAttribs }
      }
    }
  })
}
