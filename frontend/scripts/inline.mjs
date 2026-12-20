import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dist = join(here, '..', 'dist')

let html = readFileSync(join(dist, 'index.html'), 'utf8')

// 内联 CSS
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_m, href) => {
  const css = readFileSync(join(dist, href), 'utf8')
  return `<style>\n${css}\n</style>`
})

// 内联 JS：内联的 module 脚本不触发 CORS，file:// 下可直接运行
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  const js = readFileSync(join(dist, src), 'utf8').replace(/<\/script>/gi, '<\\/script>')
  return `<script type="module">\n${js}\n</script>`
})

writeFileSync(join(dist, '单页版.html'), html, 'utf8')
console.log(`已生成 dist/单页版.html（${(html.length / 1024).toFixed(0)} KB）`)
