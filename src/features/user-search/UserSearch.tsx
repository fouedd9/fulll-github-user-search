import { SearchFeedback } from "./components/SearchFeedback";
import { SearchInput } from "./components/SearchInput";
import { UserList } from "./components/UserList";
import { useUserSearch } from "./hooks/useUserSearch";
import "./userSearch.css";

export default function UserSearch() {
  const { query, users, searchState, handleQueryChange } = useUserSearch();

  return (
    <div className="user-search">
      <header className="search-header">
        <h1>GitHub User Search</h1>
      </header>

      <main className="search-content">
        <SearchInput value={query} onChange={handleQueryChange} />

        {/* <p>Status: {searchState.status}</p>
        <p>Results: {users.length}</p> */}
        <SearchFeedback searchState={searchState} />

        {users.length > 0 && <UserList users={users} />}
      </main>
    </div>
  );
}
