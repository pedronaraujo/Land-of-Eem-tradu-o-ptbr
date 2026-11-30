// Lê os compêndios (LevelDB) do sistema land-of-eem-rpg e grava um JSON por compêndio em tools/.cache/.
// Uso: node tools/desempacotar.mjs <pasta do sistema land-of-eem-rpg>
// Precisa de: npm i classic-level (dentro de tools/)
import { ClassicLevel } from 'classic-level'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const sistema = process.argv[2]
if (!sistema) { console.error('Informe a pasta do sistema land-of-eem-rpg'); process.exit(1) }
const saida = path.join(path.dirname(new URL(import.meta.url).pathname), '.cache')
fs.mkdirSync(saida, { recursive: true })
const meta = JSON.parse(fs.readFileSync(path.join(sistema, 'system.json'), 'utf8'))
fs.writeFileSync(path.join(saida, 'system.json'), JSON.stringify({ version: meta.version, packs: meta.packs }, null, 1))
for (const p of meta.packs) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eem-'))
  fs.cpSync(path.join(sistema, p.path), tmp, { recursive: true })
  const db = new ClassicLevel(tmp, { valueEncoding: 'json' })
  const tudo = {}
  for await (const [k, v] of db.iterator()) tudo[k] = v
  await db.close()
  fs.writeFileSync(path.join(saida, `${p.name}.json`), JSON.stringify(tudo))
  console.log(p.name, Object.keys(tudo).length)
}
