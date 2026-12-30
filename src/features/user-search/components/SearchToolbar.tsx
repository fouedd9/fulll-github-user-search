import { useEffect, useRef } from "react";

type SearchToolbarProps = {
  selectedCount: number;
  isAllSelected: boolean;
  isPartiallySelected: boolean;
  hasCards: boolean;
  onToggleSelectAll: () => void;
};

export function SearchToolbar({
  selectedCount,
  isAllSelected,
  isPartiallySelected,
  hasCards,
  onToggleSelectAll,
}: SearchToolbarProps) {
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = isPartiallySelected;
    }
  }, [isPartiallySelected]);

  return (
    <div className="search-toolbar">
      <label className="search-toolbar-selection">
        <input
          ref={checkboxRef}
          type="checkbox"
          checked={isAllSelected}
          disabled={!hasCards}
          onChange={onToggleSelectAll}
          aria-label="Select all cards"
        />

        <span aria-live="polite">
          {selectedCount} {selectedCount === 1 ? "element" : "elements"}{" "}
          selected
        </span>
      </label>
    </div>
  );
}
