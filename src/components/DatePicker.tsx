import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'

type DatePickerProps = {
  value: string
  minDate: string
  onChange: (value: string) => void
}

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function DatePicker({ value, minDate, onChange }: DatePickerProps) {
  const selectedDate = new Date(`${value}T12:00:00`)
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1))
  const [isOpen, setIsOpen] = useState(false)
  const monthTitle = visibleMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const firstWeekday = (visibleMonth.getDay() + 6) % 7
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate()
  const dayCells = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  while (dayCells.length % 7 !== 0) dayCells.push(null)

  const changeMonth = (offset: number) => setVisibleMonth(current => new Date(current.getFullYear(), current.getMonth() + offset, 1))

  return <div className="date-picker">
    <button type="button" className="date-picker-trigger" aria-expanded={isOpen} onClick={() => setIsOpen(open => !open)}>
      <CalendarDays size={17} />
      <span>{selectedDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      <ChevronRight size={16} className={isOpen ? 'date-picker-chevron is-open' : 'date-picker-chevron'} />
    </button>
    {isOpen && <div className="date-picker-panel">
      <div className="calendar-header">
        <button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></button>
        <strong>{monthTitle}</strong>
        <button type="button" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></button>
      </div>
      <div className="calendar-grid" role="grid" aria-label={monthTitle}>
        {weekdays.map(day => <span className="calendar-weekday" key={day}>{day}</span>)}
        {dayCells.map((day, index) => {
          if (day === null) return <span className="calendar-empty" key={`empty-${index}`} />
          const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day)
          const dateKey = toDateKey(date)
          const isSelected = dateKey === value
          const isDisabled = dateKey < minDate
          return <button
            type="button"
            role="gridcell"
            aria-selected={isSelected}
            aria-label={date.toLocaleDateString('en-GB', { dateStyle: 'full' })}
            disabled={isDisabled}
            className={isSelected ? 'calendar-day selected' : 'calendar-day'}
            key={dateKey}
            onClick={() => { onChange(dateKey); setIsOpen(false) }}
          >{day}</button>
        })}
      </div>
      <button type="button" className="calendar-today" onClick={() => { onChange(minDate); setVisibleMonth(new Date(`${minDate}T12:00:00`)); setIsOpen(false) }}>Today</button>
    </div>}
  </div>
}
