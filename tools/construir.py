#!/usr/bin/env python3
"""Gera dados/*.mjs a partir dos compêndios do sistema (tools/.cache, ver desempacotar.mjs)
e da memória de tradução (tools/traducao/*.json, {hash do texto em inglês: texto em português}).

O repositório não guarda o texto em inglês: cada frase é identificada pelo hash (sha1, 12 dígitos)
do texto original. Se o sistema mudar um texto, o hash muda e a frase aparece em pendentes.

Uso: python3 tools/construir.py            (gera dados/ e tools/.cache/pendentes.json)
"""
import hashlib, json, re, sys, collections
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CACHE = RAIZ / 'tools' / '.cache'
MEMORIA = RAIZ / 'tools' / 'traducao'
DADOS = RAIZ / 'dados'

# Campos de texto traduzíveis (pelo nome da chave)
CAMPOS = {'name', 'description', 'source', 'caption', 'content', 'text', 'backstory', 'flaws', 'ideals',
          'personalQuest', 'relationships', 'detail', 'motivation', 'job', 'homeland', 'class', 'folk',
          'biography', 'notes', 'command'}
LISTAS = {'keywords', 'proficiencies', 'deficiencies'}
# Chaves que nunca são texto para o jogador
IGNORAR = {'_stats', 'flags', 'ownership', 'img', 'texture', '_id', 'sort', 'folder', 'origin', 'type', 'grid',
           'background', 'fog', 'foreground', 'tint', 'duration', 'statuses', 'range', 'documentUuid', 'traitType',
           'cost', 'size', 'phase', 'key', 'scope', 'formula', 'uuid', 'src', 'thumb', 'sight', 'fontFamily',
           'textColor', 'visionMode', 'fit', 'documentId', 'documentCollection'}
EMBUTIDOS = {'items.effects': ['@effects'], 'journal.pages': ['@pages'], 'tables.results': ['@results'],
             'actors.items': ['@items'], 'actors.items.effects': ['@items', '@effects'], 'scenes.levels': ['@levels']}


def h(texto):
    return hashlib.sha1(texto.encode('utf-8')).hexdigest()[:12]


def traduzivel(s):
    return isinstance(s, str) and re.search('[A-Za-z]', s) is not None


# Marcações que precisam sobreviver à tradução: links, rolagens, testes e tags de imagem
MARCAS = re.compile(r'@(?:UUID|DisplayTable|DisplayNPC|Adversary|DisplayAbility|DisplayItem|DisplayPerk|EncounterTable|ItemTable|SlimItem|SkillCheck|Icon|Midline)\[[^\]]*\]|\[\[[^\]]*\]\]|<img[^>]*>|\$\{\w+\}')


def marcas(texto):
    # a âncora (#titulo) acompanha o título traduzido da página de destino
    return {re.sub(r'#[a-z0-9-]+\]$', ']', m) for m in MARCAS.findall(texto)}


class Construtor:
    def __init__(self):
        self.mem = {}
        for f in sorted(MEMORIA.glob('*.json')):
            self.mem.update(json.loads(f.read_text(encoding='utf-8')))
        self.pendentes = collections.OrderedDict()
        self.usados = set()
        self.avisos = []

    def t(self, en, onde):
        k = h(en)
        if k in self.mem:
            self.usados.add(k)
            pt = self.mem[k]
            if marcas(en) != marcas(pt):
                self.avisos.append(f'{k} [{onde}]: marcações diferentes {sorted(marcas(en) ^ marcas(pt))}')
            return pt
        self.pendentes.setdefault(k, {'en': en, 'onde': onde})
        return None

    def parcial(self, o, onde, adversario=False):
        """Devolve a tradução parcial de um objeto de dados (ou None)."""
        out = {}
        adversario = adversario or o.get('type') == 'adversary'
        for k, v in o.items():
            if k in IGNORAR:
                continue
            if k == 'changes' and isinstance(v, list):
                if any(c.get('key') in ('system.proficiencies', 'system.deficiencies') and traduzivel(c.get('value')) for c in v):
                    novo = []
                    for c in v:
                        c = dict(c)
                        if c.get('key') in ('system.proficiencies', 'system.deficiencies') and traduzivel(c.get('value')):
                            c['value'] = self.t(c['value'], onde) or c['value']
                        novo.append(c)
                    out['changes'] = novo
                continue
            if isinstance(v, list) and v and isinstance(v[0], dict) and '_id' in v[0]:
                sub = {}
                for e in v:
                    p = self.parcial(e, onde, adversario)
                    if p:
                        sub[e['_id']] = p
                if sub:
                    out['@' + k] = sub
            elif isinstance(v, list) and k in LISTAS:
                if any(traduzivel(x) for x in v):
                    out[k] = [(self.t(x, onde) or x) if traduzivel(x) else x for x in v]
            elif isinstance(v, dict):
                p = self.parcial(v, onde, adversario)
                if p:
                    out[k] = p
            elif k in CAMPOS and traduzivel(v):
                if adversario and k in ('class', 'folk'):
                    continue  # chaves internas do sistema (bruiser, boggle...)
                pt = self.t(v, onde)
                if pt is not None and pt != v:
                    out[k] = pt
        return out

    def pacote(self, meta):
        bruto = json.loads((CACHE / f"{meta['name']}.json").read_text(encoding='utf-8'))
        entries, folders = {}, {}
        for chave, doc in bruto.items():
            _, col, ids = chave.split('!')
            ids = ids.split('.')
            onde = f"{meta['name']}:{col}:{'.'.join(ids)}"
            if col == 'folders':
                pt = self.t(doc['name'], onde)
                if pt:
                    folders[ids[0]] = pt
                continue
            p = self.parcial(doc, onde)
            if not p:
                continue
            if '.' not in col:
                entries.setdefault(ids[0], {}).update(p)
                continue
            alvo = entries.setdefault(ids[0], {})
            for nivel, id_ in zip(EMBUTIDOS[col], ids[1:]):
                alvo = alvo.setdefault(nivel, {}).setdefault(id_, {})
            alvo.update(p)
        label = self.t(meta['label'], f"{meta['name']}:label")
        return {'label': label or meta['label'], 'folders': folders, 'entries': entries}


def main():
    c = Construtor()
    sistema = json.loads((CACHE / 'system.json').read_text(encoding='utf-8'))
    DADOS.mkdir(exist_ok=True)
    nomes = []
    for meta in sistema['packs']:
        dados = c.pacote(meta)
        arq = meta['name'].replace('-', '_')
        nomes.append((meta['name'], arq))
        (DADOS / f'{arq}.mjs').write_text(
            f"// Gerado por tools/construir.py — compêndio {meta['name']} do land-of-eem-rpg {sistema['version']}\n"
            f"export default {json.dumps(dados, ensure_ascii=False, indent=1)}\n", encoding='utf-8')
    idx = ['// Gerado por tools/construir.py', f"export const VERSAO_SISTEMA = '{sistema['version']}'"]
    idx += [f"import {a} from './{a}.mjs'" for _, a in nomes]
    idx.append('export const PACOTES = {\n' + ''.join(f"  '{n}': {a},\n" for n, a in nomes) + '}')
    (DADOS / 'index.mjs').write_text('\n'.join(idx) + '\n', encoding='utf-8')
    (CACHE / 'pendentes.json').write_text(json.dumps(c.pendentes, ensure_ascii=False, indent=1), encoding='utf-8')
    total = len(c.usados) + len(c.pendentes)
    print(f'traduzidas {len(c.usados)} de {total} frases; pendentes {len(c.pendentes)}')
    por = collections.Counter(v['onde'].split(':')[0] for v in c.pendentes.values())
    for k, n in por.most_common():
        print(f'  {k}: {n}')
    for a in c.avisos:
        print('aviso:', a)
    sobra = set(c.mem) - c.usados
    if sobra:
        print(f'aviso: {len(sobra)} traduções na memória não usadas')


if __name__ == '__main__':
    main()
