/**
 * Itens de Delivery Task (Tibia) usados para destacar no /map os spawns das
 * criaturas que dropam esses itens.
 *
 * FONTE EXTERNA / ATUALIZAÇÃO: a lista oficial de itens de delivery task vem da
 * TibiaWiki (página "Task Delivery" / "Daily Task") e muda conforme o update.
 * Não inventamos dados aqui — a lista começa vazia e pode ser preenchida por
 * scripts/scrape-delivery-task.ts (TibiaWiki) ou manualmente por curadoria.
 *
 * O destaque no mapa, porém, funciona para QUALQUER item do catálogo que tenha
 * drops cadastrados (CreatureDrop): o usuário escolhe o item no seletor e o
 * /map destaca os spawns das criaturas que dropam aquele item. Se o item
 * consta nesta lista, o seletor mostra o badge "delivery task".
 */

/** Slugs (Item.slug) dos itens de delivery task conhecidos. Fonte: TibiaWiki. */
export const DELIVERY_TASK_ITEM_SLUGS: readonly string[] = [
  // Preencher via scripts/scrape-delivery-task.ts ou curadoria manual.
  // Ex.: "cheese", "meat", ... conforme a task do dia.
];

const DELIVERY_SET = new Set(DELIVERY_TASK_ITEM_SLUGS);

export function isDeliveryTaskItem(slug: string): boolean {
  return DELIVERY_SET.has(slug);
}
