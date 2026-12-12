import { memo } from 'react'
import Markdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'

// 模型输出只允许显式的 HTTP(S) 链接，不加载远程图片或解析原始 HTML。
function safeLink(url: string) {
  return /^https?:\/\//i.test(url) && URL.canParse(url) ? url : undefined
}

export default memo(function MarkdownAnswer({ content }: { content: string }) {
  return (
    <Markdown
      skipHtml
      disallowedElements={['img']}
      urlTransform={safeLink}
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      components={{
        a: ({ href, children }) => href
          ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
          : <>{children}</>,
        table: ({ children }) => <div className="table-scroll"><table>{children}</table></div>,
      }}
    >
      {content}
    </Markdown>
  )
})
