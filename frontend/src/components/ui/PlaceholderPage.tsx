interface PlaceholderPageProps {
  title: string
  description: string
  phase?: string
}

/** Simple page placeholder used until business features land in later phases. */
export function PlaceholderPage({ title, description, phase = 'Phase 1' }: PlaceholderPageProps) {
  return (
    <section className="flex flex-col items-start gap-3 py-10">
      <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">
        Coming in {phase}
      </span>
      <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
      <p className="max-w-2xl text-slate-600">{description}</p>
    </section>
  )
}