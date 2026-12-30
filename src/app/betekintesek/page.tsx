import { InsightsButton } from "@/components/actions";
import { Banner, Card, PageTitle } from "@/components/ui";
import { DISCLAIMER } from "@/lib/ai";
import { loadSession } from "@/lib/load";
import { listInsights } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const insights = await listInsights(session.owner);
  return (
    <>
      <PageTitle kicker="AI" title="Egészségi betekintések" action={<InsightsButton />} />
      <Banner tone="warn" title="Nem orvosi tanács">
        {DISCLAIMER}
      </Banner>
      <div className="mt-4 space-y-3">
        {insights.length === 0 && (
          <Card className="py-10 text-center text-mist-400">Még nincs megfigyelés. A gomb a napló alapján készít egyet.</Card>
        )}
        {insights.map((i) => (
          <Card key={i.id} className={i.severity === "warn" ? "border-load/40" : ""}>
            <div className="text-xs uppercase tracking-wider text-mist-500">{i.kind}</div>
            <h2 className="mt-1 text-lg">{i.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mist-300">{i.body}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
