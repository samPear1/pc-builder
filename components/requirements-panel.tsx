import type { Requirements } from "@/lib/steam";

const ROWS: { key: keyof Requirements; label: string }[] = [
  { key: "processor", label: "Processor" },
  { key: "graphics", label: "Graphics" },
  { key: "memory", label: "Memory" },
  { key: "storage", label: "Storage" },
  { key: "os", label: "OS" },
];

function RequirementsCard({ title, req }: { title: string; req: Requirements | null }) {
  const rows = ROWS.filter((row) => req?.[row.key]);
  return (
    <div className="flex flex-col gap-5 rounded-2xl border p-6">
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      {rows.length > 0 ? (
        <dl className="flex flex-col gap-4">
          {rows.map((row) => (
            <div key={row.key} className="flex flex-col gap-1">
              <dt className="text-sm font-medium text-muted-foreground">
                {row.label}
              </dt>
              <dd className="text-sm">{req?.[row.key]}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">Not listed by the developer.</p>
      )}
    </div>
  );
}

export function RequirementsPanel({
  minimum,
  recommended,
}: {
  minimum: Requirements | null;
  recommended: Requirements | null;
}) {
  return (
    <section aria-labelledby="system-requirements" className="flex flex-col gap-8">
      <h2
        id="system-requirements"
        className="text-2xl font-semibold tracking-tight text-balance md:text-3xl"
      >
        System requirements
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        <RequirementsCard title="Minimum" req={minimum} />
        <RequirementsCard title="Recommended" req={recommended} />
      </div>
    </section>
  );
}
