interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/** Text input for destination search with a leading icon. */
export function SearchBar({
  value,
  onChange,
  placeholder = 'Search destinations, cities or countries...',
}: SearchBarProps) {
  return (
    <div className="relative">
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-4 my-auto h-5 w-5 text-slate-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.75}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.2-5.2m1.7-5.8a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="input rounded-2xl py-3.5 pl-11 pr-4 shadow-sm"
      />
    </div>
  )
}