import assert from 'node:assert/strict'
import test from 'node:test'
import { ChatApiError, streamChatMessage } from '../src/features/chat/api/chatApi.ts'

const encoder = new TextEncoder()
const headers = { 'Content-Type': 'text/event-stream; charset=UTF-8' }
const event = (name, payload) => `event: message_${name}\ndata: ${JSON.stringify(payload)}\n\n`
const start = event('start', { requestId: 'r1' })
const delta = (content) => event('delta', { content })
const end = event('completed', { finishReason: 'stop' })

function sse(text) {
  return new Response(text, { headers })
}

test('POST 仅发送当前问题，逐字节拆分 UTF-8、多行 data 和 CRLF/LF', async (t) => {
  const data = ': ping\n\n' + (start + delta('中文📘')).replaceAll('\n', '\r\n')
    + 'event:message_delta\ndata:{"content":\ndata:"  保留空格"}\n\n' + end
  const fetch = t.mock.method(globalThis, 'fetch', async () => sse(new ReadableStream({
    start(controller) {
      for (const byte of encoder.encode(data)) controller.enqueue(Uint8Array.of(byte))
      controller.close()
    },
  })))
  const chunks = []
  const { signal } = new AbortController()
  await streamChatMessage('本次问题', signal, (content) => chunks.push(content))
  assert.deepEqual(chunks, ['中文📘', '  保留空格'])
  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, '/api/v1/chat/stream')
  assert.equal(init.method, 'POST')
  assert.equal(init.signal, signal)
  assert.deepEqual(JSON.parse(init.body), { message: '本次问题' })
  assert.equal(init.headers['Content-Type'], 'application/json')
  assert.match(init.headers.Accept, /text\/event-stream/)
  assert.match(init.headers.Accept, /application\/problem\+json/)
})

test('会话每轮独立选择教练模式，跟随默认时省略 mode', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => sse(start + delta('好') + end))
  for (const mode of ['EXPLAIN', 'TUTOR', 'INTERVIEW', undefined]) {
    await streamChatMessage('接口', new AbortController().signal, () => {}, '123', mode)
    const [url, init] = fetch.mock.calls.at(-1).arguments
    assert.equal(url, '/api/v1/conversations/123/messages/stream')
    assert.deepEqual(JSON.parse(init.body), mode ? { message: '接口', mode } : { message: '接口' })
  }
})

test('知识库问答发送服务端 ID，并在正文前返回真实引用', async (t) => {
  const citation = {
    documentId: '77',
    chunkId: '2133566171625025538',
    title: 'Spring AI',
    sourceName: 'rag.md',
    pageNumber: 3,
    sectionTitle: 'Vector Store',
    chunkIndex: 1,
    score: 0.83,
    snippet: 'pgvector stores embeddings',
  }
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    sse(start + event('sources', { sources: [citation] }) + delta('基于资料回答') + end))
  const sources = []

  await streamChatMessage(
    'RAG 怎么检索？',
    new AbortController().signal,
    () => {},
    '9',
    'TUTOR',
    '42',
    (items) => sources.push(...items),
  )

  const [url, init] = fetch.mock.calls[0].arguments
  assert.equal(url, '/api/v1/conversations/9/messages/stream')
  assert.deepEqual(JSON.parse(init.body), {
    message: 'RAG 怎么检索？',
    mode: 'TUTOR',
    knowledgeBaseId: '42',
  })
  assert.deepEqual(sources, [citation])
})

test('保留 HTTP ProblemDetail 和流中异常的错误信息，错误后忽略剩余事件', async (t) => {
  const problem = { detail: 'AI 服务暂时无法完成回答，请稍后重试。', code: 50200, requestId: 'r1' }
  const results = [
    Response.json(problem, { status: 504, headers: { 'Content-Type': 'application/problem+json' } }),
    sse(start + delta('已收到') + event('error', problem) + delta('多余') + end),
  ]
  t.mock.method(globalThis, 'fetch', async () => results.shift())
  const chunks = []
  for (let i = 0; i < 2; i++) {
    await assert.rejects(streamChatMessage('问题', new AbortController().signal, (s) => chunks.push(s)), {
      name: 'ChatApiError', message: problem.detail, requestId: problem.requestId, code: problem.code,
    })
  }
  assert.deepEqual(chunks, ['已收到'])
})

test('拒绝截断、乱序、损坏、无内容和非事件流响应', async (t) => {
  const results = [
    sse(start + delta('部分') + end.slice(0, -1)),
    sse(delta('乱序') + end),
    sse(start + 'event: message_delta\ndata: {\n\n' + end),
    sse(start + event('sources', { sources: [{ documentId: '77' }] }) + end),
    sse(start + delta(' ') + end),
    new Response('页面'),
  ]
  t.mock.method(globalThis, 'fetch', async () => results.shift())
  while (results.length) {
    await assert.rejects(streamChatMessage('问题', new AbortController().signal, () => {}), ChatApiError)
  }
})

test('停止会取消底层流，已排队的事件不会继续更新，新请求独立完成', { timeout: 2000 }, async (t) => {
  const aborted = new AbortController()
  const cancelled = Promise.withResolvers()
  const old = sse(new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(start + delta('保留') + delta('忽略')))
    },
    cancel() { cancelled.resolve() },
  }))
  t.mock.method(globalThis, 'fetch', async (_, { signal }) => signal === aborted.signal
    ? old : sse(start + delta('新回答') + end + delta('忽略')))
  const first = []
  const second = []
  const pending = streamChatMessage('问题一', aborted.signal, (s) => {
    first.push(s)
    aborted.abort()
  })
  await Promise.all([
    assert.rejects(pending, { name: 'AbortError' }),
    cancelled.promise,
    streamChatMessage('问题二', new AbortController().signal, (s) => second.push(s)),
  ])
  assert.deepEqual(first, ['保留'])
  assert.deepEqual(second, ['新回答'])
})
