import { useMemo } from 'react'
import { priorityMeta, insightBanner, type Priority, type Suggestion } from '../data/mock'
import { IconAlert, IconChevronRight, IconClock, IconYuan } from './icons'

export function SuggestionList({
  suggestions,
  onOpen,
}: {
  suggestions: Suggestion[]
  onOpen: (id: string) => void
}) {
  const sorted = useMemo(
    () => [...suggestions].sort((a, b) => priorityMeta[a.priority].order - priorityMeta[b.priority].order),
    [suggestions],
  )

  const counts = useMemo(() => {
    const c: Record<Priority, number> = { urgent: 0, important: 0, normal: 0, watch: 0 }
    for (const s of suggestions) c[s.priority] += 1
    return c
  }, [suggestions])

  return (
    <div className="report">
      <div className="report-head">
        <div>
          <div className="report-kicker">养护建议</div>
          <h2>本次分析共 {suggestions.length} 条建议</h2>
        </div>
        <div className="report-counts">
          {(['urgent', 'important', 'normal', 'watch'] as Priority[])
            .filter((p) => counts[p] > 0)
            .map((p) => (
              <span key={p} className={`count-pill ${p}`}>
                {priorityMeta[p].label} {counts[p]}
              </span>
            ))}
        </div>
      </div>

      <div className="insight">
        <span className="insight-icon">
          <IconAlert size={16} />
        </span>
        <div className="insight-text">
          <strong>{insightBanner.title}</strong>
          <p>{insightBanner.text}</p>
        </div>
      </div>

      <div className="sug-list">
        {sorted.map((s) => (
          <button key={s.id} className={`sug-card ${s.priority}`} onClick={() => onOpen(s.id)}>
            <span className={`prio ${s.priority}`}>{priorityMeta[s.priority].label}</span>
            <span className="sug-body">
              <span className="sug-title">
                <b>{s.part}</b>
                <i>·</i>
                {s.action}
                {s.isNew && <em className="new-tag">新增</em>}
              </span>
              <span className="sug-reason">{s.reason}</span>
              <span className="sug-meta">
                <span>
                  <IconClock size={12} /> {s.time}
                </span>
                <span>
                  <IconYuan size={12} /> {s.cost}
                </span>
                <span>依据 {s.evidence.length} 条</span>
              </span>
            </span>
            <IconChevronRight size={16} className="sug-arrow" />
          </button>
        ))}
      </div>
    </div>
  )
}
