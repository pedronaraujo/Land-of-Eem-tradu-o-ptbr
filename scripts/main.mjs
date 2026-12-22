// Land of Eem — Compêndio em Português
// Traduz, sem alterar o sistema, o conteúdo dos compêndios do land-of-eem-rpg
// (classes, habilidades, povos, equipamentos, tabelas, diários, aventura, personagens prontos).
// Os textos ficam em dados/*.mjs, gerados por tools/construir.py.

import { PACOTES } from '../dados/index.mjs'
import ICONES from '../dados/icones.mjs'

const MODULO = 'eem-traducao-ptbr'
const SISTEMA = 'land-of-eem-rpg'

/** Traduções por id completo do compêndio (ex.: "land-of-eem-rpg.classes"). */
const TRADUCOES = new Map(Object.entries(PACOTES).map(([nome, dados]) => [`${SISTEMA}.${nome}`, dados]))

/**
 * Aplica uma tradução parcial sobre os dados de origem de um documento (muta e devolve `src`).
 * Chaves que começam com "@" apontam para coleções embutidas (arrays de objetos com _id):
 * a tradução é um objeto { [_id]: tradução parcial }.
 */
export function aplicar(src, tr) {
  if (!src || !tr) return src
  for (const [chave, valor] of Object.entries(tr)) {
    if (chave.startsWith('@')) {
      const lista = src[chave.slice(1)]
      if (!Array.isArray(lista)) continue
      for (const e of lista) if (e && typeof e === 'object' && valor[e._id]) aplicar(e, valor[e._id])
    } else if (valor && typeof valor === 'object' && !Array.isArray(valor)) {
      if (src[chave] && typeof src[chave] === 'object') aplicar(src[chave], valor)
    } else if (chave in src || chave === 'name') {
      src[chave] = Array.isArray(valor) ? foundry.utils.deepClone(valor) : valor
    }
  }
  return src
}

const ARTE_PADRAO = 'systems/land-of-eem-rpg/assets/tokens/'
const caminhoIcone = (m) => `modules/${MODULO}/assets/icones/${m}.svg`

/** Troca a arte genérica do sistema (gear/ability/perk/quirk.webp) pelo ícone desenhado do item. */
export function aplicarIcones(pack, dados) {
  const mapa = ICONES[pack.split('.').pop()]
  if (!mapa || !dados?._id || !icones()) return dados
  const trocar = (doc, chave) => {
    const m = mapa[chave]
    if (m && (!doc.img || doc.img.startsWith(ARTE_PADRAO))) doc.img = caminhoIcone(m)
  }
  trocar(dados, dados._id)
  for (const item of Array.isArray(dados.items) ? dados.items : []) if (item?._id) trocar(item, `${dados._id}.${item._id}`)
  return dados
}

function traduzirDocumento(pack, dados) {
  const t = TRADUCOES.get(pack)
  if (!t || !dados?._id) return dados
  aplicarIcones(pack, dados)
  const tr = t.entries?.[dados._id] ?? (t.folders?.[dados._id] ? { name: t.folders[dados._id] } : null)
  return tr ? aplicar(dados, tr) : dados
}

/** Na entrada do índice só existem alguns campos; o nome original fica guardado para buscas por nome. */
function traduzirIndice(pack, entrada) {
  if (entrada?._id && 'img' in entrada) aplicarIcones(pack, entrada)
  const tr = TRADUCOES.get(pack)?.entries?.[entrada?._id]
  if (!tr) return entrada
  entrada.nomeOriginal ??= entrada.name
  const parcial = {}
  for (const k of Object.keys(tr)) if (k in entrada || k === 'name') parcial[k] = tr[k]
  return aplicar(entrada, parcial)
}

function icones() {
  try { return game.settings.get(MODULO, 'icones') } catch { return true }
}

function ativo() {
  try { return game.settings.get(MODULO, 'ativo') } catch { return true }
}

/** Busca no índice também pelo nome em inglês: o sistema procura tabelas por nome (ex.: "Random NPC - First Names"). */
function buscaPorNomeOriginal(pack) {
  const indice = pack.index
  if (!indice || indice.__eemNomeOriginal) return
  const original = indice.getName.bind(indice)
  indice.getName = function (nome, opcoes) {
    return original(nome, { ...opcoes, strict: false }) ?? this.find((e) => e.nomeOriginal === nome) ??
      (opcoes?.strict ? original(nome, opcoes) : undefined)
  }
  Object.defineProperty(indice, '__eemNomeOriginal', { value: true })
}

/** Intercepta as leituras de compêndio no banco do cliente (documentos completos e índice). */
function instalarBackend() {
  const Backend = foundry.data.ClientDatabaseBackend
  const original = Backend.prototype._getDocuments
  Backend.prototype._getDocuments = async function (documentClass, operation, user) {
    const pack = operation?.pack
    if (!pack || !TRADUCOES.has(pack) || !ativo()) return original.call(this, documentClass, operation, user)
    if (operation.index) {
      const res = await original.call(this, documentClass, operation, user)
      for (const e of res ?? []) traduzirIndice(pack, e)
      return res
    }
    const classe = new Proxy(documentClass, {
      get(alvo, prop, receptor) {
        if (prop === 'fromSource') return (dados, opcoes) => alvo.fromSource(traduzirDocumento(pack, dados), opcoes)
        return Reflect.get(alvo, prop, receptor)
      },
    })
    return original.call(this, classe, operation, user)
  }
}

/** Antes de os compêndios serem montados: rótulos, pastas e índice que vêm em game.data. */
function traduzirMetadados() {
  for (const meta of game.data?.packs ?? []) {
    const id = `${meta.packageName}.${meta.name}`
    const t = TRADUCOES.get(id)
    if (!t) continue
    if (t.label) meta.label = t.label
    for (const f of meta.folders ?? []) if (t.folders?.[f._id]) f.name = t.folders[f._id]
    for (const e of meta.index ?? []) traduzirIndice(id, e)
  }
}

/** Põe ou tira a capa de livro de um diário ou de uma janela de compêndio. */
function vestir(app) {
  const { JournalEntrySheet } = foundry.applications.sheets.journal
  const { Compendium } = foundry.applications.sidebar.apps
  const classe = app instanceof JournalEntrySheet ? 'eem-diario' : app instanceof Compendium ? 'eem-compendio' : null
  if (!classe || !app.element) return
  const liga = game.settings.get(MODULO, 'livro')
  app.element.classList.toggle('eem-livro', liga)
  app.element.classList.toggle(classe, liga)
}
Hooks.on('renderJournalEntrySheet', vestir)
Hooks.on('renderCompendium', vestir)

Hooks.once('init', () => {
  game.settings.register(MODULO, 'ativo', {
    name: 'Traduzir o compêndio do sistema',
    hint: 'Mostra em português (nomes oficiais do Livro Básico) o conteúdo dos compêndios do Land of Eem. Desligue para ver o original em inglês.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
    requiresReload: true,
  })
  game.settings.register(MODULO, 'icones', {
    name: 'Ícones ilustrados nos itens',
    hint: 'Troca a imagem genérica dos equipamentos, habilidades, Benefícios e Peculiaridades do compêndio por ícones desenhados no estilo da ficha ilustrada.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
    requiresReload: true,
  })
  game.settings.register(MODULO, 'livro', {
    name: 'Diários e compêndios em forma de livro',
    hint: 'Usa o mesmo desenho das fichas nos diários e nas janelas de compêndio. Vale só para você; desligue para voltar ao visual do Foundry.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
    onChange: () => { for (const app of foundry.applications.instances.values()) vestir(app) },
  })
  if (!ativo()) return
  traduzirMetadados()
  instalarBackend()
})

Hooks.once('setup', () => {
  if (!ativo()) return
  for (const id of TRADUCOES.keys()) {
    const pack = game.packs.get(id)
    if (!pack) continue
    for (const e of pack.index) traduzirIndice(id, e)
    buscaPorNomeOriginal(pack)
  }
})

Hooks.once('ready', () => {
  const api = { aplicar, aplicarIcones, icones: ICONES, traducoes: TRADUCOES, ativo }
  const mod = game.modules.get(MODULO)
  if (mod) mod.api = api
})
