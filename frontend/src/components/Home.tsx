import { historyRecords, type Account, type AnalysisRecord } from '../data/mock'
import { Brand } from './Brand'
import { IconChevronRight, IconDoc, IconLogout, IconPlus } from './icons'

export function Home({
  user,
  onNew,
  onOpen,
  onLogout,
}: {
  user: Account
  onNew: () => void
  onOpen: (r: AnalysisRecord) => void
  onLogout: () => void
}) {
  return (
    <div className="home">
      <header className="home-top">
        <Brand />
        <div className="home-user">
          <span className="avatar-sm">{user.name.slice(0, 1)}</span>
          <span className="home-user-text">
            <strong>{user.name}</strong>
            <small>{user.role}</small>
          </span>
          <button className="logout-btn" onClick={onLogout}>
            <IconLogout size={15} /> 退出
          </button>
        </div>
      </header>

      <main className="home-main">
        <div className="home-hello">
          <h1>你好，{user.name}</h1>
          <p>上传一份桥梁定期检查报告，生成按紧急程度排序的养护建议。</p>
        </div>

        <button className="new-card" onClick={onNew}>
          <span className="new-icon">
            <IconPlus size={22} />
          </span>
          <span className="new-text">
            <strong>新建分析</strong>
            <span>上传检测报告 / 病害台账，自动生成养护建议与处置措施</span>
          </span>
          <span className="new-cta">
            开始 <IconChevronRight size={15} />
          </span>
        </button>

        <section className="history">
          <div className="section-head">
            <h2>历史分析</h2>
            <span className="count">{historyRecords.length} 条记录</span>
          </div>
          <div className="history-list">
            {historyRecords.map((r) => (
              <button key={r.id} className="history-item" onClick={() => onOpen(r)}>
                <span className="hist-icon">
                  <IconDoc size={18} />
                </span>
                <span className="hist-main">
                  <span className="hist-title">
                    {r.bridge}
                    <em>{r.route}</em>
                  </span>
                  <span className="hist-sub">
                    {r.date} · {r.files} 份材料 · {r.suggestions} 条建议
                  </span>
                </span>
                <span className={`hist-status ${r.status === '待复核' ? 'pending' : 'done'}`}>{r.status}</span>
                <IconChevronRight size={16} className="hist-arrow" />
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
