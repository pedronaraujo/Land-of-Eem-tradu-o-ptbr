// Teste simples: node tests/aplicar.test.mjs (precisa de tools/.cache, ver tools/desempacotar.mjs)
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.Hooks = { once() {}, on() {} }
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x) } }
const { aplicar, aplicarIcones } = await import('../scripts/main.mjs')
const { PACOTES } = await import('../dados/index.mjs')

const cache = (p) => JSON.parse(fs.readFileSync(new URL(`../tools/.cache/${p}.json`, import.meta.url)))

// Item de classe com efeito embutido (como o servidor entrega: efeitos como objetos)
const classes = cache('classes')
const item = structuredClone(classes['!items!7ZeAkQ9NaD5FOHog'])
item.effects = item.effects.map((id) => structuredClone(classes[`!items.effects!7ZeAkQ9NaD5FOHog.${id}`]))
aplicar(item, PACOTES.classes.entries[item._id])
assert.equal(item.name, 'Saqueador')
assert.match(item.system.description, /@SkillCheck\[treasureHunting\]\{Teste de Caça ao Tesouro\}/)
assert.equal(item.effects[0].name, 'Saqueador: +1 em Caça ao Tesouro')
assert.equal(item.system.source, 'Masmorreiro')
assert.equal(item.type, 'ability')

// Efeito com proficiência: o valor da mudança é traduzido, a chave não
const folk = cache('folk')
const humano = structuredClone(folk['!items!0ywKyeG4ShfUnhH1'])
humano.effects = humano.effects.map((id) => structuredClone(folk[`!items.effects!0ywKyeG4ShfUnhH1.${id}`]))
aplicar(humano, PACOTES.folk.entries[humano._id])
assert.equal(humano.name, 'Chamativo')
assert.equal(humano.effects[0].system.changes[0].key, 'system.deficiencies')
assert.equal(humano.effects[0].system.changes[0].value, 'Furtividade em Povoados')

// Ator com itens embutidos
const atores = cache('actors')
const ator = structuredClone(atores['!actors!plvjEC1ARN2BNR7s'])
ator.items = ator.items.map((id) => structuredClone(atores[`!actors.items!plvjEC1ARN2BNR7s.${id}`]))
aplicar(ator, PACOTES.actors.entries[ator._id])
assert.equal(ator.system.homeland, 'O Lamaçal')
assert.equal(ator.system.class, 'Gnomo')
assert.ok(ator.items.some((i) => i.name === 'Chapéu'))

// Pasta e rótulo
assert.equal(PACOTES.folk.folders['WUIoxGva6TB2EQAo'], 'Humanos')
assert.equal(PACOTES.classes.label, 'Classes')
console.log('ok')

// Ícones: troca a arte genérica do sistema, inclusive nos itens embutidos, e preserva arte própria
const mundanos = cache('mundane-items')
const besta = structuredClone(Object.values(mundanos).find((v) => v.name === 'Crossbow'))
aplicarIcones('land-of-eem-rpg.mundane-items', besta)
assert.equal(besta.img, 'modules/eem-traducao-ptbr/assets/icones/besta.svg')
const comArte = { ...structuredClone(besta), img: 'worlds/x/arte.webp' }
aplicarIcones('land-of-eem-rpg.mundane-items', comArte)
assert.equal(comArte.img, 'worlds/x/arte.webp')
const ator2 = structuredClone(atores['!actors!plvjEC1ARN2BNR7s'])
ator2.items = ator2.items.map((id) => structuredClone(atores[`!actors.items!plvjEC1ARN2BNR7s.${id}`]))
aplicarIcones('land-of-eem-rpg.actors', ator2)
assert.ok(ator2.items.every((i) => i.img.startsWith('modules/eem-traducao-ptbr/assets/icones/')))
for (const m of new Set(Object.values((await import('../dados/icones.mjs')).default).flatMap(Object.values)))
  assert.ok(fs.existsSync(new URL(`../assets/icones/${m}.svg`, import.meta.url)), m)
console.log('ok')

