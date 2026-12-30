type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SearchInput({ value, onChange }: SearchInputProps) {
  return (
    <div className="search-input">
      <input
        id="github-search"
        type="search"
        aria-label="Search GitHub users"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search input"
        autoComplete="off"
      />
    </div>
  );
}
