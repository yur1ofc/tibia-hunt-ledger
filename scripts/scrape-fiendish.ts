/**
 * ESQUELETO — NÃO EXECUTADO.
 *
 * Scraper da TibiaWiki para popular a tabela FiendishSpot com a criatura
 * fiendish do dia e seus locais (dados de atualização DIÁRIA e externa).
 *
 * Fonte alvo (externa): https://tibia.fandom.com/wiki/Fiendish — lista a
 * criatura fiendish atual e os locais onde ela pode aparecer.
 *
 * Contrato esperado ao implementar:
 *   - buscar a página Fiendish na TibiaWiki;
 *   - extrair (creatureName, spots: [{ x, y, z, notes }]);
 *   - casar creatureName com o catálogo local (Creature.slug) quando houver;
 *   - upsert em FiendishSpot por slug estável, atualizando lastSeenAt = hoje
 *     e marcando source = "TIBIAWIKI";
 *   - spots de dias anteriores podem ser mantidos com lastSeenAt antigo
 *     (histórico) ou arquivados — decidir na implementação.
 *
 * Agendamento sugerido: rodar 1x ao dia (cron) para manter a camada do /map
 * atualizada. Até lá a tabela fica vazia e o /map não mostra a camada Fiendish.
 *
 * Uso (quando implementado):
 *   npx tsx scripts/scrape-fiendish.ts
 */
console.log("scrape-fiendish.ts: esqueleto documentado — implementar scraping da TibiaWiki (Fiendish).");
