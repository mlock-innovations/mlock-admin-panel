import { GLOSSARY } from '../lib/glossary';

// Every business term used on the page, in plain words. Closed by default.
export default function Glossary() {
  return (
    <details className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <summary className="cursor-pointer text-sm font-semibold text-foreground">What these terms mean</summary>
      <dl className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
        {GLOSSARY.map((entry) => (
          <div key={entry.term}>
            <dt className="text-sm font-medium text-foreground">{entry.term}</dt>
            <dd className="mt-0.5 text-sm text-muted-foreground">{entry.meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
