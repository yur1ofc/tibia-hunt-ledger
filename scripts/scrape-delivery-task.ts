/**
 * ESQUELETO — NÃO EXECUTADO.
 *
 * Scraper da TibiaWiki para preencher DELIVERY_TASK_ITEM_SLUGS em
 * src/features/map/delivery-task.ts com os itens da delivery task atual
 * (a task muda conforme o update — dado externo).
 *
 * Fonte alvo (externa): https://tibia.fandom.com/wiki/Task_Delivery (página
 * "Task Delivery" / "Daily Task") — lista os itens pedidos na task do dia.
 *
 * Contrato esperado ao implementar:
 *   - buscar a página de Task Delivery na TibiaWiki;
 *   - extrair os nomes dos itens pedidos;
 *   - casar cada item com Item.slug do catálogo local (slugify do nome);
 *   - escrever os slugs em DELIVERY_TASK_ITEM_SLUGS (delivery-task.ts) ou
 *     em uma tabela/arquivo de configuração — o /map mostra o badge
 *     "delivery task" no seletor de destaque de itens.
 *
 * Observação: o destaque por item no /map funciona para QUALQUER item com
 * drops cadastrados (CreatureDrop) — esta lista só adiciona o badge.
 *
 * Uso (quando implementado):
 *   npx tsx scripts/scrape-delivery-task.ts
 */
console.log("scrape-delivery-task.ts: esqueleto documentado — implementar scraping da TibiaWiki (Task Delivery).");
