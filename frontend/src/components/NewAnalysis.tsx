import { useRef, useState } from 'react'
import { IconBack, IconCheck, IconFile, IconTrash, IconUpload } from './icons'

const STEPS = ['文档解析', '结构化提取', '关联规范知识库', '生成养护建议']

export function NewAnalysis({ onBack, onDone }: { onBack: () => void; onDone: (files: File[]) => void }) {
  const [files, setFiles] = useState<File[]>([])
  const [parsing, setParsing] = useState(false)
  const [step, setStep] = useState(0)
  const [drag, setDrag] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const addFiles = (list: FileList | null) => {
    if (!list) return
    const next = Array.from(list)
    setFiles((prev) => [...prev, ...next])
  }

  const useSample = () => {
    const f1 = new File([''], '桃浦河桥_2023年定期检查报告.pdf', { type: 'application/pdf' })
    const f2 = new File([''], '桃浦河桥_病害台账_2023.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    setFiles([f1, f2])
  }

  const start = () => {
    if (files.length === 0) return
    setParsing(true)
    setStep(0)
    let i = 0
    const timer = window.setInterval(() => {
      i += 1
      if (i >= STEPS.length) {
        window.clearInterval(timer)
        window.setTimeout(() => onDone(files), 350)
      } else {
        setStep(i)
      }
    }, 650)
  }

  return (
    <div className="newpage">
      <header className="new-top">
        <button className="back-btn" onClick={onBack}>
          <IconBack size={16} /> 返回
        </button>
        <span className="new-top-title">新建分析</span>
      </header>

      <main className="new-main">
        <div className="new-head">
          <h1>上传检查材料</h1>
          <p>支持 PDF、Word、Excel、CSV。上传后自动解析病害台账、评分与变化趋势。</p>
        </div>

        <div
          className={`dropzone${drag ? ' drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDrag(true)
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDrag(false)
            addFiles(e.dataTransfer.files)
          }}
          onClick={() => inputRef.current?.click()}
        >
          <span className="drop-icon">
            <IconUpload size={26} />
          </span>
          <strong>点击或拖拽文件到此处上传</strong>
          <span className="drop-sub">支持一次上传多份报告 / 台账</span>
          <input
            ref={inputRef}
            type="file"
            multiple
            hidden
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
            onChange={(e) => {
              addFiles(e.target.files)
              e.target.value = ''
            }}
          />
        </div>

        <div className="sample-row">
          <span>没有现成文件？</span>
          <button className="link-btn" onClick={useSample}>
            使用示例：桃浦河桥 2023 年检查报告
          </button>
        </div>

        {files.length > 0 && (
          <div className="file-list">
            {files.map((f, i) => (
              <div className="file-item" key={`${f.name}-${i}`}>
                <span className="file-icon">
                  <IconFile size={17} />
                </span>
                <span className="file-main">
                  <strong>{f.name}</strong>
                  <small>{f.size > 0 ? `${Math.max(1, Math.round(f.size / 1024))} KB` : '示例文件'}</small>
                </span>
                <button
                  className="file-remove"
                  onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  aria-label="移除"
                >
                  <IconTrash size={15} />
                </button>
              </div>
            ))}
          </div>
        )}

        {parsing && (
          <div className="parsing">
            {STEPS.map((s, i) => (
              <div className={`parse-step${i < step ? ' done' : i === step ? ' active' : ''}`} key={s}>
                <span className="parse-dot">{i < step ? <IconCheck size={12} /> : i + 1}</span>
                {s}
              </div>
            ))}
          </div>
        )}

        <div className="new-actions">
          <button className="primary-btn big" disabled={files.length === 0 || parsing} onClick={start}>
            {parsing ? '正在分析…' : `开始分析${files.length ? `（${files.length} 份材料）` : ''}`}
          </button>
        </div>
      </main>
    </div>
  )
}
