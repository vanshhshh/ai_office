export function PageTitle({
  title,
  subtitle,
  generatedAt,
  eyebrow
}: {
  title: string;
  subtitle?: string;
  generatedAt?: string;
  eyebrow?: string;
}): JSX.Element {
  return (
    <header className="space-y-2">
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">{title}</h1>
      {subtitle ? <p className="text-sm text-[hsl(var(--muted-foreground))]">{subtitle}</p> : null}
      {generatedAt ? (
        <p className="text-xs text-[hsl(var(--muted-foreground))]">Generated {new Date(generatedAt).toLocaleString()}</p>
      ) : null}
    </header>
  );
}
