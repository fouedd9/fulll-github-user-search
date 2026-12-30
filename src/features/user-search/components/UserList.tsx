import type { UserCardInstance } from "../model/types";
import { UserCard } from "./UserCard";

type UserListProps = {
  cards: UserCardInstance[];
  selectedIds: ReadonlySet<string>;
  onToggleSelection: (instanceId: string) => void;
  isEditMode: boolean;
};

export function UserList({
  cards,
  selectedIds,
  onToggleSelection,
  isEditMode,
}: UserListProps) {
  return (
    <ul className="user-list" aria-label="GitHub search results">
      {cards.map((card) => (
        <li className="user-list-item" key={card.instanceId}>
          <UserCard
            user={card.user}
            isSelected={selectedIds.has(card.instanceId)}
            onToggleSelection={() => onToggleSelection(card.instanceId)}
            isEditMode={isEditMode}
          />
        </li>
      ))}
    </ul>
  );
}
