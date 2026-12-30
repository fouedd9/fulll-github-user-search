import { describe, expect, it } from "vitest";
import { duplicateSelectedCards, deleteSelectedCards } from "./cardOperations";
import type { UserCardInstance } from "./types";

const cards: UserCardInstance[] = [
  {
    instanceId: "card-1",
    user: {
      id: 1,
      login: "react-developer",
      avatar_url: "https://avatars.githubusercontent.com/u/1",
      html_url: "https://github.com/react-developer",
    },
  },
  {
    instanceId: "card-2",
    user: {
      id: 2,
      login: "typescript-developer",
      avatar_url: "https://avatars.githubusercontent.com/u/2",
      html_url: "https://github.com/typescript-developer",
    },
  },
  {
    instanceId: "card-3",
    user: {
      id: 3,
      login: "angular-developer",
      avatar_url: "https://avatars.githubusercontent.com/u/3",
      html_url: "https://github.com/angular-developer",
    },
  },
];

describe("duplicateSelectedCards", () => {
  it("returns unchanged card contents when nothing is selected", () => {
    const result = duplicateSelectedCards(cards, new Set());

    expect(result).toEqual(cards);
  });

  it("inserts a duplicate immediately after the selected card", () => {
    const result = duplicateSelectedCards(cards, new Set(["card-2"]));

    expect(result).toHaveLength(4);

    expect(result[0]).toBe(cards[0]);
    expect(result[1]).toBe(cards[1]);
    expect(result[2].user).toEqual(cards[1].user);
    expect(result[3]).toBe(cards[2]);
  });

  it("assigns a new instance ID while preserving GitHub user data", () => {
    const result = duplicateSelectedCards(cards, new Set(["card-1"]));

    const original = result[0];
    const duplicate = result[1];

    expect(duplicate).not.toBe(original);
    expect(duplicate.instanceId).not.toBe(original.instanceId);
    expect(duplicate.user).toEqual(original.user);
  });

  it("duplicates every selected card in the correct order", () => {
    const result = duplicateSelectedCards(cards, new Set(["card-1", "card-3"]));

    expect(result).toHaveLength(5);

    expect(result.map((card) => card.user.id)).toEqual([1, 1, 2, 3, 3]);
  });

  it("generates unique instance IDs across repeated duplications", () => {
    const selectedIds = new Set(["card-1"]);

    const firstResult = duplicateSelectedCards(cards, selectedIds);

    const secondResult = duplicateSelectedCards(firstResult, selectedIds);

    const instanceIds = secondResult.map((card) => card.instanceId);

    expect(secondResult).toHaveLength(5);
    expect(new Set(instanceIds).size).toBe(instanceIds.length);
  });

  it("does not mutate the original cards or selection", () => {
    const originalCards = structuredClone(cards);
    const selectedIds = new Set(["card-1"]);

    duplicateSelectedCards(cards, selectedIds);

    expect(cards).toEqual(originalCards);
    expect(selectedIds).toEqual(new Set(["card-1"]));
  });

  it("returns an empty array when there are no cards", () => {
    expect(duplicateSelectedCards([], new Set())).toEqual([]);
  });
});

describe("deleteSelectedCards", () => {
  it("returns unchanged card contents when nothing is selected", () => {
    const result = deleteSelectedCards(cards, new Set());

    expect(result).toEqual(cards);
  });

  it("deletes only the selected card", () => {
    const result = deleteSelectedCards(cards, new Set(["card-2"]));

    expect(result).toEqual([cards[0], cards[2]]);
  });

  it("deletes multiple selected cards", () => {
    const result = deleteSelectedCards(cards, new Set(["card-1", "card-3"]));

    expect(result).toEqual([cards[1]]);
  });

  it("returns an empty array when all cards are selected", () => {
    const selectedIds = new Set(cards.map((card) => card.instanceId));

    expect(deleteSelectedCards(cards, selectedIds)).toEqual([]);
  });

  it("deletes a duplicate independently of its original card", () => {
    const duplicatedCards = duplicateSelectedCards(cards, new Set(["card-1"]));

    const duplicate = duplicatedCards[1];

    const result = deleteSelectedCards(
      duplicatedCards,
      new Set([duplicate.instanceId]),
    );

    expect(result).toEqual(cards);
  });

  it("does not mutate the original cards or selection", () => {
    const originalCards = structuredClone(cards);
    const selectedIds = new Set(["card-2"]);

    deleteSelectedCards(cards, selectedIds);

    expect(cards).toEqual(originalCards);
    expect(selectedIds).toEqual(new Set(["card-2"]));
  });

  it("returns an empty array when there are no cards", () => {
    expect(deleteSelectedCards([], new Set())).toEqual([]);
  });
});
