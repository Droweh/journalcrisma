import { Fragment } from 'react'
import type { ReactNode } from 'react'

type Block =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; items: string[] }
  | { type: 'quote'; lines: string[] }

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /\*\*(.+?)\*\*/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
    nodes.push(<strong key={key}>{match[1]}</strong>)
    key += 1
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: string[] | null = null
  let quote: string[] | null = null

  function flush() {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraph })
      paragraph = []
    }
    if (list) {
      blocks.push({ type: 'list', items: list })
      list = null
    }
    if (quote) {
      blocks.push({ type: 'quote', lines: quote })
      quote = null
    }
  }

  for (const line of lines) {
    if (line.trim() === '') {
      flush()
      continue
    }
    const listMatch = /^[-*]\s+(.*)$/.exec(line)
    if (listMatch) {
      if (paragraph.length > 0 || quote) flush()
      if (!list) list = []
      list.push(listMatch[1])
      continue
    }
    const quoteMatch = /^>\s?(.*)$/.exec(line)
    if (quoteMatch) {
      if (paragraph.length > 0 || list) flush()
      if (!quote) quote = []
      quote.push(quoteMatch[1])
      continue
    }
    if (list || quote) flush()
    paragraph.push(line)
  }
  flush()
  return blocks
}

function renderLines(lines: string[]) {
  return lines.map((line, index) => (
    <Fragment key={index}>
      {index > 0 && <br />}
      {renderInline(line)}
    </Fragment>
  ))
}

export function MarkdownContent({ content }: { content: string }) {
  const blocks = parseBlocks(content)
  if (blocks.length === 0) return null

  return (
    <div className="markdown-body">
      {blocks.map((block, index) => {
        if (block.type === 'list') {
          return (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ul>
          )
        }
        if (block.type === 'quote') {
          return <blockquote key={index}>{renderLines(block.lines)}</blockquote>
        }
        return <p key={index}>{renderLines(block.lines)}</p>
      })}
    </div>
  )
}
