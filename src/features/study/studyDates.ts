import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'

export const maxStudyDays = 90

// 接口使用 LocalDate，不能用 UTC 时间戳截取日期。
export function isoDay(date: Date) {
  return format(date, 'yyyy-MM-dd')
}

export function dateLabel(value: string, omitYear = false) {
  return format(parseISO(value), omitYear ? 'M月d日' : 'yyyy年M月d日')
}

export function shiftDay(value: string, days: number) {
  return isoDay(addDays(parseISO(value), days))
}

export function periodLength(start: string, end: string) {
  return differenceInCalendarDays(parseISO(end), parseISO(start)) + 1
}

export function validPeriod(start: string, end: string) {
  const days = periodLength(start, end)
  return days >= 1 && days <= maxStudyDays && start >= '0001-01-01' && end <= '9999-12-31'
}

export function inPeriod(date: string, start: string, end: string) {
  return Boolean(start && end && date >= start && date <= end)
}
