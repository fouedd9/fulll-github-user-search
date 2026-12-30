import { SearchInput } from "./components/SearchInput";
import { useUserSearch } from "./hooks/useUserSearch";

export default function UserSearch() {
  const { query, users, searchState, handleQueryChange } = useUserSearch();

  return (
    <main>
      <h1>GitHub User Search</h1>

      <SearchInput value={query} onChange={handleQueryChange} />
      <p>Status: {searchState.status}</p>
      <p>Results: {users.length}</p>
    </main>
  );
}
