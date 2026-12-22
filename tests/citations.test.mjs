import assert from 'node:assert/strict'
import test from 'node:test'
import { citationMarkers, safeLink } from '../src/features/chat/citations.ts'

const text = (value) => ({ type: 'text', value })
const element = (tagName, value) => ({ type: 'element', tagName, properties: {}, children: [text(value)] })

test('相邻引用保留检索顺序，缺失或未生成完的引用不跳转', () => {
  const paragraph = element('p', '说明[资料2][资料1]、【资料 2】[资料3][资料')
  citationMarkers(2)({ type: 'root', children: [paragraph] })
  assert.deepEqual(paragraph.children.map((node) => node.value ?? node.properties.dataCitation),
    ['说明', 1, 0, '、', 1, '[资料3][资料'])
})

test('不替换代码和链接内的资料编号', () => {
  const children = ['pre', 'code', 'a'].map((tag) => element(tag, '[资料1]'))
  const original = structuredClone(children)
  citationMarkers(1)({ type: 'root', children })
  assert.deepEqual(children, original)
})

test('仅允许显式的 HTTP(S) 地址作为外链', () => {
  assert.equal(safeLink('https://example.org/guide'), 'https://example.org/guide')
  for (const url of ['file:///notes.md', 'javascript:alert(1)', '//example.org', 'notes.md', 'https://']) {
    assert.equal(safeLink(url), undefined)
  }
})
