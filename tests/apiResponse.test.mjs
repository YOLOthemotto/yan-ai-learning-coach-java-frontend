import assert from 'node:assert/strict'
import test from 'node:test'
import { readApiResponse } from '../src/lib/apiResponse.ts'

test('unwraps successful BaseResponse data', async () => {
  const result = await readApiResponse(Response.json({ code: 0, data: { id: '42' }, message: 'ok' }))
  assert.deepEqual(result, { id: '42' })
})

test('uses ProblemDetail details for HTTP errors', async () => {
  await assert.rejects(
    readApiResponse(Response.json({ detail: '会话不存在', code: 40400 }, { status: 404 })),
    { message: '会话不存在' },
  )
})

test('rejects business errors even when HTTP status is successful', async () => {
  await assert.rejects(
    readApiResponse(Response.json({ code: 40001, data: null, message: '业务操作失败' })),
    { message: '业务操作失败' },
  )
})
