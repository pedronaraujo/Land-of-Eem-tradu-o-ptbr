// Gerado por tools/construir.py — compêndio macros do land-of-eem-rpg 2.2.4
export default {
 "label": "Macros",
 "folders": {},
 "entries": {
  "gf3VHawwKIeOd2Du": {
   "name": "Rolar Itens Mundanos"
  },
  "lJvygbFWyuq7YeiB": {
   "name": "Rolar PNJ Aleatório",
   "command": "const sections = []\n\nfor (const table of [\n  await fromUuid(\"Compendium.land-of-eem-rpg.tables.RollTable.YT8rfT3UVFFC2t6Y\"),\n  await fromUuid(\"Compendium.land-of-eem-rpg.tables.RollTable.696xv1lmlKSyqH8i\"),\n  await fromUuid(\"Compendium.land-of-eem-rpg.tables.RollTable.uEFr1h9bhHlu6A17\"),\n  await fromUuid(\"Compendium.land-of-eem-rpg.tables.RollTable.fJfg7BPHZDikSn8I\"),\n  await fromUuid(\"Compendium.land-of-eem-rpg.tables.RollTable.xeqehtn5lTVbA4tJ\"),\n  await fromUuid(\"Compendium.land-of-eem-rpg.tables.RollTable.KlnH2ylzhx8iJzne\"),\n]) {\n  const draw = await table.draw({ displayChat: false });\n  sections.push(draw.results[0].text)\n}\n\nconst [fname, lname, folk, job, detail, motivation] = sections\n\nChatMessage.create({\n  user: game.user._id,\n  speaker: ChatMessage.getSpeaker(),\n  content: `<p>${fname} ${lname}, ${job} ${folk} ${detail}, ${motivation}</p><p class=\"createNPC center\" data-sections=\"${encodeURIComponent(JSON.stringify(sections))}\"><strong><a>Criar Ator PNJ</a></strong></p>`,\n  whisper: game.users.filter((u) => u.isGM).map((u) => u.id)\n})"
  }
 }
}
