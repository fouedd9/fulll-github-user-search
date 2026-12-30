type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SearchInput({ value, onChange }: SearchInputProps) {
  return (
    <div className="search-input">
      <label htmlFor="github-search">Search GitHub users</label>

      <input
        id="github-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search users..."
        autoComplete="off"
      />
    </div>
  );
}
