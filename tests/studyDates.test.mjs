import assert from 'node:assert/strict'
import test from 'node:test'
import { dateLabel, inPeriod, periodLength, shiftDay, validPeriod } from '../src/features/study/studyDates.ts'

test('学习周期包含起止日期，支持单日、闰日和 90 天边界', () => {
  assert.equal(validPeriod('2028-02-29', '2028-02-29'), true)
  assert.equal(validPeriod('2028-01-01', '2028-03-30'), true)
  assert.equal(validPeriod('2028-01-01', '2028-03-31'), false)
  assert.equal(validPeriod('2028-03-01', '2028-02-29'), false)
  assert.equal(validPeriod('', ''), false)
})

test('按本地日历计算快捷周期，跨月、跨年和夏令时不偏移', () => {
  assert.equal(shiftDay('2026-12-29', 6), '2027-01-04')
  assert.equal(shiftDay('2028-02-28', 1), '2028-02-29')
  assert.equal(periodLength('2026-03-06', '2026-03-12'), 7)
  assert.equal(dateLabel('2026-12-01'), '2026年12月1日')
})

test('延期不允许原日期，任务可安排在截止日但不能超出周期', () => {
  const min = shiftDay('2027-01-01', 1)
  assert.equal(inPeriod('2027-01-01', min, '2027-01-03'), false)
  assert.equal(inPeriod('2027-01-03', min, '2027-01-03'), true)
  assert.equal(inPeriod('2027-01-04', min, '2027-01-03'), false)
})
