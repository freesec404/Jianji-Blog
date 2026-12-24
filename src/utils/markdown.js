/**
 * 轻量安全 Markdown 渲染器。
 * 不依赖第三方库：先转义全部 HTML，再生成受控标签，避免文章内容里的脚本被执行。
 * 支持：标题、段落、粗体、斜体、删除线、行内代码、代码块、引用、有序/无序列表、分隔线、链接、图片。
 */

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ESCAPE_MAP[ch])
}

function renderInline(raw) {
  const escaped = escapeHtml(raw)
  const codeTokens = []
  let text = escaped.replace(/`([^`]+)`/g, (_, code) => {
    codeTokens.push(`<code>${code}</code>`)
    return `\u0000${codeTokens.length - 1}\u0000`
  })
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  text = text.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
  text = text.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">')
  text = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
  )
  return text.replace(/\u0000(\d+)\u0000/g, (_, index) => codeTokens[Number(index)] || '')
}

export function renderMarkdown(raw) {
  const source = String(raw || '').replace(/\r\n?/g, '\n')
  const lines = source.split('\n')
  const html = []
  let paragraph = []
  let listType = null
  let listItems = []
  let quoteLines = []
  let inCode = false
  let codeLines = []

  const flushParagraph = () => {
    if (paragraph.length) {
      html.push(`<p>${paragraph.map(renderInline).join('<br>')}</p>`)
      paragraph = []
    }
  }
  const flushList = () => {
    if (listType) {
      html.push(`<${listType}>${listItems.map(item => `<li>${renderInline(item)}</li>`).join('')}</${listType}>`)
      listType = null
      listItems = []
    }
  }
  const flushQuote = () => {
    if (quoteLines.length) {
      html.push(`<blockquote>${quoteLines.map(renderInline).join('<br>')}</blockquote>`)
      quoteLines = []
    }
  }
  const flushAll = () => {
    flushParagraph()
    flushList()
    flushQuote()
  }

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      if (inCode) {
        html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
        codeLines = []
        inCode = false
      } else {
        flushAll()
        inCode = true
      }
      continue
    }
    if (inCode) {
      codeLines.push(line)
      continue
    }
    if (!line.trim()) {
      flushAll()
      continue
    }
    let match
    if ((match = /^(#{1,3})\s+(.+)$/.exec(line))) {
      flushAll()
      const level = Math.min(4, match[1].length + 1)
      html.push(`<h${level}>${renderInline(match[2])}</h${level}>`)
      continue
    }
    if (/^>\s?/.test(line)) {
      flushParagraph()
      flushList()
      quoteLines.push(line.replace(/^>\s?/, ''))
      continue
    }
    if ((match = /^[-*]\s+(.+)$/.exec(line))) {
      flushParagraph()
      flushQuote()
      if (listType && listType !== 'ul') flushList()
      listType = 'ul'
      listItems.push(match[1])
      continue
    }
    if ((match = /^\d+\.\s+(.+)$/.exec(line))) {
      flushParagraph()
      flushQuote()
      if (listType && listType !== 'ol') flushList()
      listType = 'ol'
      listItems.push(match[1])
      continue
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      flushAll()
      html.push('<hr>')
      continue
    }
    flushList()
    flushQuote()
    paragraph.push(line.trim())
  }
  if (inCode && codeLines.length) {
    html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
  }
  flushAll()
  return html.join('\n')
}

/** 去掉 Markdown 标记，得到纯文本摘要 */
export function stripMarkdown(raw) {
  return String(raw || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function readingTime(raw) {
  const text = String(raw || '')
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length
  const words = (text.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return Math.max(1, Math.ceil(cjk / 320 + words / 200))
}

/** 统计正文字数：中文按字计，英文与数字按词计 */
export function countWords(raw) {
  const text = String(raw || '')
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) || []).length
  const words = (text.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length
  return cjk + words
}
