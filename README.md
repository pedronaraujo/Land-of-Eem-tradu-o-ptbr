# Land of Eem — Compêndio em Português

Módulo de Foundry VTT (v14) que mostra em português o conteúdo dos compêndios do sistema **Land of Eem (Unofficial)** (`land-of-eem-rpg`), usando os nomes oficiais da versão brasileira do Livro Básico.

O sistema não é alterado: o módulo traduz os documentos no momento em que o Foundry lê os compêndios (nomes, pastas, rótulos, descrições, efeitos, resultados de tabela, páginas de diário). Os termos de conteúdo do Patreon ficam fora (continuam no nome original, em inglês).

## Instalação

Em **Instalar Módulo**, cole o manifesto:

```
https://raw.githubusercontent.com/pedronaraujo/Land-of-Eem-tradu-o-ptbr/main/module.json
```

Ative o módulo no mundo. Em **Configurações → Configurar Módulos**, a opção **Traduzir o compêndio do sistema** liga ou desliga a tradução (recarrega o mundo).

## O que fica traduzido

- Classes, habilidades e os efeitos delas (incluindo os rótulos dos botões de teste, como "Teste de Caça ao Tesouro").
- Povos, Benefícios e Peculiaridades.
- Personagens prontos (história, ideais, defeitos, missão pessoal, itens).
- Tabelas de criação de personagem.
- *(em andamento)* Itens mundanos, tabelas de encontros, diários de regras, aventura inicial e macros.

Documentos que já foram importados para o mundo antes de ativar o módulo continuam como estavam: importe de novo do compêndio para ter a versão traduzida.

Buscas do sistema por nome em inglês (por exemplo, as tabelas de NPC aleatório) continuam funcionando, porque o índice guarda o nome original.

## Diários e compêndios em forma de livro

Os diários e as janelas de compêndio usam o mesmo desenho dos outros módulos de Eem: capa de tecido costurada, índice à esquerda e página de papel, com tabelas e quadros fáceis de achar. Vale para todos os diários do mundo, inclusive os de outros módulos. Cada pessoa pode desligar em **Configurações → Diários e compêndios em forma de livro**. A base fica em `styles/eem-livro.css`, igual em todos os módulos; o que é só deste fica em `styles/livros.css`.

## Como a tradução é guardada

O repositório não guarda o texto original em inglês. Cada frase é identificada pelo hash (sha1, 12 dígitos) do texto em inglês, em `tools/traducao/*.json`. O script de construção junta isso com os compêndios do sistema e gera `dados/*.mjs`, que é o que o módulo carrega.

Para atualizar depois de uma nova versão do sistema:

```bash
cd tools && npm i && cd ..
node tools/desempacotar.mjs <pasta do sistema land-of-eem-rpg>   # gera tools/.cache
python3 tools/construir.py                                        # gera dados/ e lista as frases pendentes
python3 tools/lote.py <compêndio>                                  # mostra frases pendentes
python3 tools/gravar.py <arquivo> < traducoes.json                 # grava {hash: tradução}
node tests/aplicar.test.mjs
```

Se o sistema mudar um texto, o hash muda e a frase aparece como pendente, sem quebrar o resto.

## Ícones dos itens

Os equipamentos, habilidades, Benefícios e Peculiaridades que usam a imagem genérica do sistema recebem um ícone desenhado no estilo da ficha ilustrada (medalhão dourado). Itens com arte própria não mudam. Dá para desligar em Configurações do Mundo ("Ícones ilustrados nos itens").

Para regenerar: `python3 tools/icones/itens.py` (desenhos em `tools/icones/motivos*.py`, regras em `mapa.py`, correções por item em `itens.py`; as habilidades seguem o mapa da ficha ilustrada em `tools/icones/ficha.json`).
