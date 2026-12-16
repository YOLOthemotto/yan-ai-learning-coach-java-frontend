import assert from 'node:assert/strict'
import test from 'node:test'
import { createScrollFollow } from '../src/features/chat/scrollFollow.ts'

test('流式增长跟随，上翻后重排保持，回底恢复，发送强制回底', () => {
  const view = { scrollTop: 0, scrollHeight: 900, clientHeight: 300 }
  const follow = createScrollFollow()
  follow.sync(view)
  assert.equal(view.scrollTop, 600)
  view.scrollTop = 450
  follow.onScroll(view)
  view.scrollHeight += 200
  follow.sync(view)
  assert.equal(view.scrollTop, 450)
  view.scrollTop = 799.5
  follow.onScroll(view)
  view.clientHeight -= 50
  follow.sync(view)
  assert.equal(view.scrollTop, 850)
  view.scrollTop = 300
  follow.onScroll(view)
  follow.sync(view, true)
  assert.equal(view.scrollTop, 850)
})
