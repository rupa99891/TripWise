interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/** Text input for destination search. */
export function SearchBar({
  value,
  onChange,
  placeholder = 'Search destinations, cities or countries...',
}: SearchBarProps) {
  return (
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition-colors focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
    />
  )
}