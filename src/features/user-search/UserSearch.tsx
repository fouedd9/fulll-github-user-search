import { SearchFeedback } from "./components/SearchFeedback";
import { SearchInput } from "./components/SearchInput";
import { SearchToolbar } from "./components/SearchToolbar";
import { UserList } from "./components/UserList";
import { useUserSearch } from "./hooks/useUserSearch";
import "./userSearch.css";
export default function UserSearch() {
  const {
    query,
    cards,
    searchState,
    selectedIds,
    selectedCount,
    isAllSelected,
    isPartiallySelected,
    handleQueryChange,
    toggleSelection,
    toggleSelectAll,
    handleDuplicate,
    handleDelete,
    isEditMode,
    toggleEditMode,
  } = useUserSearch();

  return (
    <div className="user-search">
      <header className="search-header">
        <h1>GitHub User Search</h1>
      </header>

      <main className="search-content">
        <SearchInput value={query} onChange={handleQueryChange} />
        <SearchToolbar
          isEditMode={isEditMode}
          onToggleEditMode={toggleEditMode}
          selectedCount={selectedCount}
          isAllSelected={isAllSelected}
          isPartiallySelected={isPartiallySelected}
          hasCards={cards.length > 0}
          onToggleSelectAll={toggleSelectAll}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
        />
        {/* <p>Status: {searchState.status}</p>
        <p>Results: {users.length}</p> */}
        <SearchFeedback searchState={searchState} hasCards={cards.length > 0} />

        {cards.length > 0 && (
          <UserList
            cards={cards}
            selectedIds={selectedIds}
            onToggleSelection={toggleSelection}
            isEditMode={isEditMode}
          />
        )}
      </main>
    </div>
  );
}
