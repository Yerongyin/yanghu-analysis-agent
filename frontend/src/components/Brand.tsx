export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18h18" />
        <path d="M5 18V9M19 18V9" />
        <path d="M5 11c4-5.5 10-5.5 14 0" />
      </svg>
    </span>
  )
}

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <span className={`brand${light ? ' light' : ''}`}>
      <BrandMark />
      <span className="brand-text">
        <strong>养护分析</strong>
        <small>桥梁定期检查 · 养护决策</small>
      </span>
    </span>
  )
}
