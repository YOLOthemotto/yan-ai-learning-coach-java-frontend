import { useRef, useState } from 'react'
import { CalendarBlank, CaretDown, X } from '@phosphor-icons/react'
import { Popover } from 'radix-ui'
import { addDays, parseISO } from 'date-fns'
import { Calendar } from '@/components/ui/calendar'
import { dateLabel, inPeriod, isoDay, maxStudyDays, periodLength, shiftDay, validPeriod } from './studyDates'

type DateField = {
  label: string
  min: string
  max: string
  value: string
  onChange: (date: string) => void
}

type PeriodField = {
  start: string
  end: string
  onChange: (start: string, end: string) => void
}

export function StudyDate(props: DateField | PeriodField) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<Date>()
  const range = 'start' in props
  const label = range ? '学习周期' : props.label
  const ready = range || Boolean(props.min && props.max && props.min <= props.max)
  const selected = range ? props.start : props.value
  const invalid = ready && !range && Boolean(selected) && !inPeriod(selected, props.min, props.max)
  const text = !ready && !selected ? '请先选择学习周期' : !selected ? (range ? '选择开始和截止日期' : '选择日期')
    : range && props.start !== props.end
      ? `${dateLabel(props.start)} 至 ${dateLabel(props.end, props.start.slice(0, 4) === props.end.slice(0, 4))}`
      : dateLabel(selected)
  const [today, setToday] = useState(() => isoDay(new Date()))

  function changeOpen(next: boolean) {
    if (next) setToday(isoDay(new Date()))
    setOpen(next)
    setAnchor(undefined)
  }

  function selectPeriod(start: string, end: string) {
    if (!range || !validPeriod(start, end)) return
    props.onChange(start, end)
    changeOpen(false)
  }

  return (
    <div className="study-date">
      <span>{label}</span>
      <Popover.Root open={open} onOpenChange={changeOpen}>
        <div className="study-date-control">
          <Popover.Trigger ref={trigger} type="button" className="study-date-trigger" aria-label={`${label}：${text}`}
            disabled={!ready} aria-invalid={invalid} data-empty={!selected}>
            <CalendarBlank aria-hidden="true" />
            <span>{text}</span>
            {range && props.start && props.end && <small>{periodLength(props.start, props.end)} 天</small>}
            <CaretDown aria-hidden="true" />
          </Popover.Trigger>
          {selected && <button type="button" className="study-date-clear" aria-label={`清空${label}`}
            title={`清空${label}`} onClick={() => {
              changeOpen(false)
              if (range) props.onChange('', '')
              else props.onChange('')
              trigger.current?.focus()
            }}><X aria-hidden="true" weight="bold" /></button>}
        </div>
        {open && <Popover.Portal>
          <Popover.Content className="date-popover" aria-label={label} sideOffset={6} align="start"
            collisionPadding={12}>
            {range ? (
              <>
                <Calendar mode="range" required resetOnSelect
                  initialMonth={parseISO(props.start || today)}
                  selected={anchor ? { from: anchor } : props.start && props.end
                    ? { from: parseISO(props.start), to: parseISO(props.end) } : undefined}
                  disabled={anchor ? [{ before: addDays(anchor, 1 - maxStudyDays) }, { after: addDays(anchor, maxStudyDays - 1) }] : undefined}
                  onSelect={(_, day) => {
                    if (!anchor) setAnchor(day)
                    else if (day < anchor) selectPeriod(isoDay(day), isoDay(anchor))
                    else selectPeriod(isoDay(anchor), isoDay(day))
                  }} />
                <div className="date-presets">
                  {[7, 14, 30].map((days) => {
                    const start = anchor ? isoDay(anchor) : today
                    const end = shiftDay(start, days - 1)
                    return <button type="button" key={days} disabled={!validPeriod(start, end)}
                      onClick={() => selectPeriod(start, end)}>{days} 天</button>
                  })}
                  {anchor && <button type="button" onClick={() => setAnchor(undefined)}>重选</button>}
                </div>
                <p role="status">{anchor ? `再选一个日期，或从 ${dateLabel(isoDay(anchor))} 起算`
                  : '点选起止日期，或从今天起快速选择'}</p>
              </>
            ) : (
              <>
                <Calendar mode="single" required
                  initialMonth={parseISO(!invalid && selected ? selected : inPeriod(today, props.min, props.max) ? today : props.min)}
                  startMonth={parseISO(props.min)} endMonth={parseISO(props.max)}
                  disabled={[{ before: parseISO(props.min) }, { after: parseISO(props.max) }]}
                  selected={selected && !invalid ? parseISO(selected) : undefined}
                  onSelect={(date) => { props.onChange(isoDay(date)); changeOpen(false) }} />
                <p>{dateLabel(props.min)} 至 {dateLabel(props.max)}</p>
              </>
            )}
          </Popover.Content>
        </Popover.Portal>}
      </Popover.Root>
      {invalid && <small role="alert">日期超出学习周期，请重新选择。</small>}
    </div>
  )
}
