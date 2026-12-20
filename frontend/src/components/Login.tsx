import { useState, type FormEvent } from 'react'
import { accounts, type Account } from '../data/mock'
import { Brand } from './Brand'
import { IconAlert, IconCheck } from './icons'

export function Login({ onLogin }: { onLogin: (a: Account) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const acc = accounts.find((a) => a.username === username.trim() && a.password === password)
    if (!acc) {
      setError('账号或密码不正确')
      return
    }
    setError('')
    onLogin(acc)
  }

  return (
    <div className="login">
      <div className="login-left">
        <div className="login-left-top">
          <Brand light />
        </div>
        <div className="login-hero">
          <h1>
            从检查报告
            <br />
            到养护决策
          </h1>
          <p>上传一份桥梁定期检查报告，自动整理病害、评定优先级，生成带依据的养护建议。</p>
        </div>
        <ul className="login-points">
          <li>
            <IconCheck size={15} /> 报告解析与结构化提取
          </li>
          <li>
            <IconCheck size={15} /> 按紧急重要度分级排序
          </li>
          <li>
            <IconCheck size={15} /> 对话补充信息，建议实时更新
          </li>
        </ul>
        <div className="login-left-foot">养护分析 · 原型演示</div>
      </div>

      <div className="login-right">
        <form className="login-card" onSubmit={submit}>
          <h2>登录</h2>
          <p className="login-sub">使用你的账号进入养护分析工作台</p>

          <label className="field">
            <span>账号</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="请输入账号"
              autoComplete="username"
            />
          </label>

          <label className="field">
            <span>密码</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </label>

          {error && (
            <div className="login-error">
              <IconAlert size={14} /> {error}
            </div>
          )}

          <button type="submit" className="login-btn">
            登录
          </button>

          <div className="login-hint">
            <strong>演示账号</strong>
            <span>engineer / 123456（养护工程师）</span>
            <span>reviewer / 123456（技术负责人）</span>
          </div>
        </form>
      </div>
    </div>
  )
}
