"""Liga os itens dos compêndios do sistema a um ícone (medalhão no estilo da ficha ilustrada).

Gera assets/icones/*.svg (via gerar.py) e dados/icones.mjs: { pacote: { id: motivo, "idAtor.idItem": motivo } }.
Equipamentos: regras de mapa.py sobre o nome em inglês e em português, com as correções de ITEM.
Habilidades, Benefícios e Peculiaridades: o mesmo mapa da ficha ilustrada (ficha.json, do eem-ficha-personalizada).
Uso: python3 tools/icones/itens.py
"""
import json, os, sys, hashlib, collections
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
sys.path.insert(0, AQUI)
from mapa import motivo, norm
import gerar

H = lambda s: hashlib.sha1(s.encode('utf-8')).hexdigest()[:12]
PACOTES = ['mundane-items', 'actors', 'classes', 'folk']
PADRAO = {'gear': 'mochila', 'ability': 'estrela_magica', 'perk': 'estrela_magica', 'quirk': 'objeto_estranho'}
# Correções para equipamentos (nome em inglês, minúsculo)
ITEM = {
 'tabard': 'roupa', 'barding': 'cavalo', 'anti-vampire stake': 'estaca', 'war pick': 'picareta', 'warhammer': 'martelo_guerra',
 'musketeer hat': 'chapeu', 'sickle': 'foice', 'scythe': 'foice', 'chain sickle': 'foice', 'fine necklace': 'joia',
 'javelin': 'lanca', 'throwing axes (ammo)': 'machado', 'ball and chain': 'corrente', "chain 10'": 'corrente',
 'cannon balls (ammo)': 'canhao', 'swivel gun**': 'canhao', 'pauper rags': 'roupa', 'arrows (ammo)': 'flechas', 'quiver': 'flechas',
 'crossbow': 'besta', 'rucksack*': 'mochila', 'kitschy souvenir': 'objeto_estranho', 'flail': 'mangual', 'scourge': 'chicote',
 'magnet': 'ima', 'bottle': 'garrafa', 'bottle of fake blood': 'garrafa', 'claws': 'garras', 'waterskin': 'odre', 'pitchfork': 'forcado',
 'wax': 'vela', 'candelabra': 'vela', 'cage': 'gaiola', 'river ball': 'brinquedo', 'marching band baton': 'cajado', 'pipe': 'engrenagem',
 'huge feather': 'pena_grande', 'big wrench': 'chave_inglesa', 'friendship bracelets': 'pulseira', 'wedding ring': 'joia',
 'talisman': 'amuleto', 'hot sauce': 'garrafa', 'snazzy duster': 'roupa', 'change of fine clothing': 'roupa', 'trenchcoat': 'capa',
 'snowshoes': 'bota', 'gas mask': 'mascara', 'mace': 'maca', 'morning star': 'maca', 'club': 'porrete', 'greatclub': 'porrete',
 'truncheon': 'porrete', 'sap': 'porrete', 'trident': 'tridente', 'harpoon': 'tridente', 'mannequin': 'roupa', 'straight jacket': 'roupa',
 'stone idol': 'objeto_estranho', 'muzzle': 'cachorro', 'glaive': 'lanca', 'khopesh': 'espada', 'wig': 'chapeu',
}

def chave(n): return ' '.join(norm(n).replace('*', '').split())

def icone_gear(en, pt):
    m = ITEM.get(en.lower().strip())
    if m: return m
    m, _ = motivo([en, pt])
    return m or PADRAO['gear']

def main():
    trad = {}
    for f in os.listdir(os.path.join(AQUI, '..', 'traducao')):
        trad.update(json.load(open(os.path.join(AQUI, '..', 'traducao', f))))
    ficha = json.load(open(os.path.join(AQUI, 'ficha.json')))
    saida, uso = {}, collections.Counter()
    for p in PACOTES:
        dados = json.load(open(os.path.join(RAIZ, 'tools', '.cache', f'{p}.json')))
        out = {}
        for k, v in dados.items():
            tipo = v.get('type')
            if tipo not in PADRAO: continue
            img = v.get('img') or ''
            if img and not img.startswith('systems/land-of-eem-rpg/assets/tokens/'): continue  # arte própria do sistema
            en = v['name']; pt = trad.get(H(en), en)
            if isinstance(pt, dict): pt = pt.get('name', en)
            m = icone_gear(en, pt) if tipo == 'gear' else (ficha.get(chave(en)) or ficha.get(chave(pt)) or motivo([en, pt])[0] or PADRAO[tipo])
            if m not in gerar.M: m = PADRAO[tipo]
            ids = k.split('!')[-1]  # "id" ou "idPai.id"
            out[ids] = m; uso[m] += 1
        saida[p] = dict(sorted(out.items()))
    js = '// Gerado por tools/icones/itens.py — ícone de cada item dos compêndios do sistema\nexport default ' + json.dumps(saida, ensure_ascii=False, indent=0) + '\n'
    open(os.path.join(RAIZ, 'dados', 'icones.mjs'), 'w').write(js)
    usados = set(uso)
    pasta = os.path.join(RAIZ, 'assets', 'icones'); os.makedirs(pasta, exist_ok=True)
    for f in os.listdir(pasta): os.remove(os.path.join(pasta, f))
    for n in sorted(usados): open(os.path.join(pasta, f'{n}.svg'), 'w').write(gerar.svg(n))
    print({p: len(v) for p, v in saida.items()}, 'ícones diferentes:', len(usados))

if __name__ == '__main__':
    main()
