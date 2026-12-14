// Read names from already loaded user data; never turn a relation key into a label.
export function collectUserLabels(sources: unknown[]): Map<string, string> {
  const labels = new Map<string, string>()
  const seen = new WeakSet<object>()
  function visit(value: unknown) {
    if (!value || typeof value !== 'object' || seen.has(value)) return
    seen.add(value)
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    const row = value as Record<string, unknown>
    const id = row.user_id ?? row._id ?? row.id
    if (typeof id === 'string') {
      const label = [row.full_name, row.user_full_name, row.user_name, row.email, row.user_email]
        .find((name): name is string => typeof name === 'string' && Boolean(name.trim()) && name.trim() !== id)
      if (label) labels.set(id, label.trim())
    }
    for (const key of ['data', 'result', 'results', 'items', 'users', 'profile', 'pages']) visit(row[key])
  }
  sources.forEach(visit)
  return labels
}
