import type { UserCardInstance } from "./types";

export function duplicateSelectedCards(
  cards: UserCardInstance[],
  selectedIds: ReadonlySet<string>,
): UserCardInstance[] {
  return cards.flatMap((card) => {
    if (!selectedIds.has(card.instanceId)) {
      return [card];
    }

    const duplicate: UserCardInstance = {
      ...card,
      instanceId: crypto.randomUUID(),
    };

    return [card, duplicate];
  });
}

export function deleteSelectedCards(
  cards: UserCardInstance[],
  selectedIds: ReadonlySet<string>,
): UserCardInstance[] {
  return cards.filter((card) => !selectedIds.has(card.instanceId));
}
