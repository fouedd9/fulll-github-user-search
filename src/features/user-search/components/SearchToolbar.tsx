import { useEffect, useRef } from "react";

type SearchToolbarProps = {
  selectedCount: number;
  isAllSelected: boolean;
  isPartiallySelected: boolean;
  hasCards: boolean;
  onToggleSelectAll: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  isEditMode: boolean;
  onToggleEditMode: () => void;
};

export function SearchToolbar({
  selectedCount,
  isAllSelected,
  isPartiallySelected,
  hasCards,
  onToggleSelectAll,
  onDuplicate,
  onDelete,
  isEditMode,
  onToggleEditMode,
}: SearchToolbarProps) {
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkboxRef.current) {
      checkboxRef.current.indeterminate = isPartiallySelected;
    }
  }, [isPartiallySelected, isEditMode]);

  return (
    <div className="search-toolbar">
      <label className="search-toolbar-edit-mode">
        <input
          type="checkbox"
          checked={isEditMode}
          onChange={onToggleEditMode}
        />
        <span>Edit mode</span>
      </label>
      {isEditMode && (
        <>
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

          <div className="search-toolbar-actions">
            <button
              type="button"
              className="search-toolbar-button"
              aria-label="Duplicate selected cards"
              title="Duplicate selected cards"
              disabled={selectedCount === 0}
              onClick={onDuplicate}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="8" y="8" width="12" height="12" rx="2" />
                <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
              </svg>
            </button>

            <button
              type="button"
              className="search-toolbar-button"
              aria-label="Delete selected cards"
              title="Delete selected cards"
              disabled={selectedCount === 0}
              onClick={onDelete}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M5 6l1 14h12l1-14" />
                <path d="M9 6V3h6v3" />
                <path d="M10 10v6M14 10v6" />
              </svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
