import { useState } from 'react'
import { Login } from './components/Login'
import { Home } from './components/Home'
import { NewAnalysis } from './components/NewAnalysis'
import { Workspace } from './components/Workspace'
import { accounts, type Account, type AnalysisRecord } from './data/mock'

const LS_KEY = 'yh_analysis_user'

type Page = 'home' | 'new' | 'workspace'

function readUser(): Account | null {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { username?: string }
    return accounts.find((a) => a.username === parsed.username) ?? null
  } catch {
    return null
  }
}

export default function App() {
  const [user, setUser] = useState<Account | null>(readUser)
  const [page, setPage] = useState<Page>('home')
  const [analysis, setAnalysis] = useState<{ bridge: string; route: string; date: string; files: number } | null>(null)

  if (!user) {
    return (
      <Login
        onLogin={(a) => {
          setUser(a)
          try {
            localStorage.setItem(LS_KEY, JSON.stringify({ username: a.username }))
          } catch {
            /* ignore */
          }
          setPage('home')
        }}
      />
    )
  }

  const logout = () => {
    try {
      localStorage.removeItem(LS_KEY)
    } catch {
      /* ignore */
    }
    setUser(null)
    setPage('home')
    setAnalysis(null)
  }

  if (page === 'new') {
    return (
      <NewAnalysis
        onBack={() => setPage('home')}
        onDone={(files) => {
          setAnalysis({ bridge: '桃浦河桥', route: 'S5 沪嘉高速', date: '2023-03-15', files: files.length })
          setPage('workspace')
        }}
      />
    )
  }

  if (page === 'workspace' && analysis) {
    return (
      <Workspace
        user={user}
        title={`${analysis.bridge} · 养护分析`}
        subtitle={`${analysis.route} · 2023 年定期检查`}
        files={analysis.files}
        onBack={() => setPage('home')}
        onLogout={logout}
      />
    )
  }

  return (
    <Home
      user={user}
      onNew={() => setPage('new')}
      onOpen={(r: AnalysisRecord) => {
        setAnalysis({ bridge: r.bridge, route: r.route, date: r.date, files: r.files })
        setPage('workspace')
      }}
      onLogout={logout}
    />
  )
}
