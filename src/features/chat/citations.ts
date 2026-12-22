import type { Element, Root, ElementContent } from 'hast'

export function safeLink(url?: string) {
  return url && /^https?:\/\//i.test(url) && URL.canParse(url) ? url : undefined
}

// 在 Markdown 解析后只处理普通文本，保留链接、代码和不匹配的编号。
export function citationMarkers(count: number) {
  function transform(node: Root | Element) {
    if (node.type === 'element' && ['a', 'pre', 'code', 'button'].includes(node.tagName)) return
    for (let i = node.children.length - 1; i >= 0; i--) {
      const child = node.children[i]
      if (child.type === 'element') transform(child)
      if (child.type !== 'text') continue
      const parts: ElementContent[] = []
      let offset = 0
      for (const match of child.value.matchAll(/(?:\[资料\s*([1-9]\d*)\]|【资料\s*([1-9]\d*)】)/gu)) {
        const index = Number(match[1] ?? match[2]) - 1
        if (index >= count) continue
        if (match.index > offset) parts.push({ type: 'text', value: child.value.slice(offset, match.index) })
        parts.push({
          type: 'element', tagName: 'span', properties: { dataCitation: index },
          children: [{ type: 'text', value: match[0] }],
        })
        offset = match.index + match[0].length
      }
      if (!offset) continue
      if (offset < child.value.length) parts.push({ type: 'text', value: child.value.slice(offset) })
      node.children.splice(i, 1, ...parts)
    }
  }
  return transform
}
