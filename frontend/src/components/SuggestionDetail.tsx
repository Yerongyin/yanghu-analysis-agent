import { priorityMeta, type Suggestion } from '../data/mock'
import { IconBack } from './icons'

export function SuggestionDetail({ s, onBack }: { s: Suggestion; onBack: () => void }) {
  return (
    <div className="report detail">
      <button className="back-link" onClick={onBack}>
        <IconBack size={14} /> 返回建议目录
      </button>

      <div className="detail-head">
        <span className={`prio ${s.priority}`}>{priorityMeta[s.priority].label}</span>
        <span className="detail-part">{s.part}</span>
        {s.isNew && <span className="new-tag">新增</span>}
      </div>

      <h1 className="detail-title">{s.action}</h1>
      <p className="detail-reason">{s.reason}</p>

      <section className="d-sec">
        <h3>存在的问题</h3>
        <ul className="d-list">
          {s.problem.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </section>

      <section className="d-sec">
        <h3>建议措施</h3>
        <ol className="d-steps">
          {s.measures.map((m, i) => (
            <li key={i}>
              <span className="step-num">{i + 1}</span>
              <span className="step-text">
                {m.text}
                {m.note && <em>{m.note}</em>}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="d-sec">
        <h3>依据</h3>
        <ul className="d-evidence">
          {s.evidence.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      </section>

      <div className="d-cost">
        <div>
          <span>预估费用</span>
          <strong>{s.cost}</strong>
        </div>
        <div>
          <span>建议时限</span>
          <strong>{s.time}</strong>
        </div>
        <div>
          <span>来源</span>
          <strong>{s.source}</strong>
        </div>
      </div>

      <p className="detail-hint">提示：选中左侧任意文字，可以「复制」或「问 AI」。</p>
    </div>
  )
}
