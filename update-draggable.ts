import { readFileSync, writeFileSync } from 'fs'
import { globSync } from 'glob'

const files = globSync('apps/kapruka-agent/components/kalpa/**/*.tsx')

for (const file of files) {
  let content = readFileSync(file, 'utf8')
  let original = content

  content = content.replace(/(<(?:img|Image)\b(?![^>]*\bdraggable=)[^>]*?)\/?>/g, (match, p1) => {
    if (match.endsWith('/>')) {
      return `${p1} draggable={false} />`
    } else {
      return `${p1} draggable={false}>`
    }
  })

  if (content !== original) {
    writeFileSync(file, content, 'utf8')
    console.log(`Updated ${file}`)
  }
}
