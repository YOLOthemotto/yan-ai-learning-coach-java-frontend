import { useState } from 'react'
import { CaretDown, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { addMonths, format, isSameMonth, startOfMonth } from 'date-fns'
import { DayPicker, type DayPickerProps } from 'react-day-picker'
import { zhCN } from 'react-day-picker/locale'
import './calendar.css'

type CalendarProps = DayPickerProps & { initialMonth: Date }

export function Calendar({ initialMonth, startMonth, endMonth, ...props }: CalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(initialMonth))
  const [panel, setPanel] = useState<'days' | 'months' | 'years'>('days')
  const year = month.getFullYear()
  const [yearPage, setYearPage] = useState(year - 5)
  const first = startMonth && startOfMonth(startMonth)
  const last = endMonth && startOfMonth(endMonth)
  const minYear = first?.getFullYear() ?? 1
  const maxYear = last?.getFullYear() ?? 9999

  function unavailable(date: Date) {
    return date.getFullYear() < minYear || date.getFullYear() > maxYear ||
      Boolean((first && date < first) || (last && date > last))
  }

  function showYear(nextYear: number) {
    const next = addMonths(month, (nextYear - year) * 12)
    setMonth(first && next < first ? first : last && next > last ? last : next)
  }

  function move(direction: number) {
    if (panel === 'years') setYearPage(yearPage + direction * 12)
    else if (panel === 'months') showYear(year + direction)
    else setMonth(addMonths(month, direction))
  }

  function navButton(direction: -1 | 1) {
    const previous = direction === -1
    const Icon = previous ? CaretLeft : CaretRight
    const unit = panel === 'years' ? '组年份' : panel === 'months' ? '年' : '个月'
    const disabled = panel === 'days' ? unavailable(addMonths(month, direction))
      : panel === 'months' ? previous ? year <= minYear : year >= maxYear
        : previous ? yearPage <= minYear : yearPage + 11 >= maxYear
    return <button type="button" disabled={disabled} aria-label={`${previous ? '上一' : '下一'}${unit}`}
      onClick={() => move(direction)}><Icon aria-hidden="true" /></button>
  }

  return (
    <div className="coach-calendar">
      <div className="calendar-header">
        {navButton(-1)}
        {panel === 'years' ? (
          <button type="button" onClick={() => setPanel('days')} aria-label="返回日期">
            {Math.max(1, yearPage)} — {Math.min(9999, yearPage + 11)}
          </button>
        ) : (
          <div>
            <button type="button" aria-label={`选择年份，${year}年`} onClick={() => {
              setYearPage(year - 5)
              setPanel('years')
            }}>{year}年 <CaretDown aria-hidden="true" /></button>
            <button type="button" aria-label={`选择月份，${month.getMonth() + 1}月`} aria-expanded={panel === 'months'}
              onClick={() => setPanel(panel === 'months' ? 'days' : 'months')}>
              {month.getMonth() + 1}月 <CaretDown aria-hidden="true" />
            </button>
          </div>
        )}
        {navButton(1)}
      </div>
      {panel === 'days' ? (
        <DayPicker {...props} month={month} onMonthChange={setMonth} startMonth={startMonth} endMonth={endMonth}
          locale={zhCN} weekStartsOn={1} hideNavigation
          formatters={{ formatWeekdayName: (date) => '日一二三四五六'[date.getDay()] }} />
      ) : (
        <div className="calendar-options" role="group" aria-label={panel === 'years' ? '年份' : '月份'}>
          {Array.from({ length: 12 }, (_, index) => {
            if (panel === 'years') {
              const option = yearPage + index
              return <button type="button" key={option} disabled={option < minYear || option > maxYear}
                aria-pressed={option === year} onClick={() => {
                  showYear(option)
                  setPanel('months')
                }}>{option > 0 && option <= 9999 ? option : ''}</button>
            }
            const option = addMonths(month, index - month.getMonth())
            return <button type="button" key={index} disabled={unavailable(option)}
              aria-pressed={isSameMonth(option, month)} onClick={() => {
                setMonth(option)
                setPanel('days')
              }}>{format(option, 'M月')}</button>
          })}
        </div>
      )}
    </div>
  )
}
