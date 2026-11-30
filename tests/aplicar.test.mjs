// Teste simples: node tests/aplicar.test.mjs (precisa de tools/.cache, ver tools/desempacotar.mjs)
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.Hooks = { once() {}, on() {} }
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x) } }
const { aplicar } = await import('../scripts/main.mjs')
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
