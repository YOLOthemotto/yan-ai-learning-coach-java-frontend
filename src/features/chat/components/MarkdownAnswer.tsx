import { memo, useCallback, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, CaretRight, Files, X } from '@phosphor-icons/react'
import { Dialog } from 'radix-ui'
import Markdown, { type Components } from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'

import type { KnowledgeCitation } from '@/features/knowledge/types'
import { citationMarkers, safeLink } from '../citations'
import './citations.css'

export default memo(function MarkdownAnswer({ content, sources }: { content: string; sources: KnowledgeCitation[] }) {
  const [selected, setSelected] = useState<number | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const showSource = useCallback((index: number, button: HTMLButtonElement) => {
    trigger.current = button
    setSelected(index)
  }, [])
  const source = selected === null ? undefined : sources[selected]
  const url = safeLink(source?.sourceUrl)
  const components = useMemo<Components>(() => ({
    span: ({ node, children, ...props }) => {
      const index = node?.properties.dataCitation
      if (typeof index !== 'number') return <span {...props}>{children}</span>
      const citation = sources[index]
      const href = safeLink(citation.sourceUrl)
      const label = `资料 ${index + 1}：${citation.sourceName}`
      return href
        ? <a href={href} className="citation-chip" target="_blank" rel="noopener noreferrer"
            aria-label={`${label}，打开网页`} title={label}>{index + 1}<ArrowUpRight aria-hidden="true" /></a>
        : <button className="citation-chip" type="button" aria-label={label} title={label} aria-haspopup="dialog"
            onClick={(event) => showSource(index, event.currentTarget)}>{index + 1}</button>
    },
    a: ({ href, children }) => href
      ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
      : <>{children}</>,
    table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
  }), [sources, showSource])
  return (
    <>
      <div className="markdown">
        <Markdown
          skipHtml
          disallowedElements={['img']}
          urlTransform={safeLink}
          remarkPlugins={[remarkGfm]}
          rehypePlugins={sources.length ? [[citationMarkers, sources.length], rehypeHighlight] : [rehypeHighlight]}
          components={components}
        >
          {content}
        </Markdown>
      </div>
    {sources.length > 0 && (
      <Dialog.Root open={source !== undefined} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <button type="button" className="citation-summary" aria-haspopup="dialog"
          onClick={(event) => showSource(0, event.currentTarget)}>
          <Files aria-hidden="true" />查看来源<span>{sources.length} 个片段</span><CaretRight aria-hidden="true" />
        </button>
        {source && selected !== null && (
          <Dialog.Portal>
            <Dialog.Overlay className="knowledge-backdrop" />
            <Dialog.Content className="citation-viewer" onCloseAutoFocus={(event) => {
              event.preventDefault()
              trigger.current?.focus({ preventScroll: true })
            }}>
              <header>
                <Dialog.Title>资料来源</Dialog.Title>
                <Dialog.Close className="knowledge-close" aria-label="关闭来源"><X aria-hidden="true" /></Dialog.Close>
              </header>
              <Dialog.Description>资料 {selected + 1} / {sources.length}</Dialog.Description>
              <section key={source.chunkId} className="citation-excerpt" aria-live="polite">
                <h3>{source.sourceName}</h3>
                <p>{source.pageNumber !== null && `第 ${source.pageNumber} 页 · `}
                  切片 {source.chunkIndex + 1} · 相似度 {Math.round(source.score * 100)}%</p>
                {source.sectionTitle && source.sectionTitle !== source.title && <strong>{source.sectionTitle}</strong>}
                <blockquote>{source.snippet}</blockquote>
                {url && <a href={url} target="_blank" rel="noopener noreferrer">打开原网页 <ArrowUpRight /></a>}
              </section>
              {sources.length > 1 && <nav aria-label="切换来源">
                {sources.map((item, index) => (
                  <button type="button" key={item.chunkId} aria-pressed={selected === index}
                    onClick={() => setSelected(index)}>
                    <span>{index + 1}</span>
                    <span title={item.sourceName}>{item.sourceName}</span>
                    <small>{item.pageNumber !== null ? `第 ${item.pageNumber} 页 · ` : ''}切片 {item.chunkIndex + 1}</small>
                  </button>
                ))}
              </nav>}
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    )}
    </>
  )
})
