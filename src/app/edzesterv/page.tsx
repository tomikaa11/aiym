import { PlanButton } from "@/components/actions";
import { Banner, Card, PageTitle } from "@/components/ui";
import { DISCLAIMER } from "@/lib/ai";
import { loadSession } from "@/lib/load";
import { latestPlan } from "@/lib/queries";

export default async function Page() {
  const session = await loadSession();
  if (!session.signedIn) return null;
  const plan = await latestPlan(session.owner);
  return (
    <>
      <PageTitle kicker="AI edző" title="Edzésterv" action={<PlanButton />} />
      <Banner tone="info" title="Nem orvosi tanács">
        {DISCLAIMER} A terv a közelmúltbeli terhelés, alvás, HRV és tevékenységek alapján készül (futás / bringa / erő).
      </Banner>
      {!plan ? (
        <Card className="mt-4 py-12 text-center text-mist-400">Még nincs terv. A gomb 4 hetet generál a naplódból.</Card>
      ) : (
        <div className="mt-4 space-y-4">
          <Card>
            <h2 className="text-xl font-medium">{plan.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-mist-300">{plan.summary}</p>
            <p className="mt-2 text-xs text-mist-500">Napló-alapú edzőmotor (nem orvosi modell)</p>
          </Card>
          {(plan.weeks || []).map((w) => (
            <Card key={w.week}>
              <h3 className="font-medium">
                {w.week}. hét — {w.focus}
              </h3>
              <ul className="mt-3 divide-y divide-ink-600">
                {w.days.map((d) => (
                  <li key={d.day} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                    <div>
                      <span className="text-mist-500">{d.day}</span>
                      <div className="font-medium">{d.title}</div>
                      <p className="text-mist-400">{d.detail}</p>
                    </div>
                    <span className="h-fit rounded-full border border-ink-600 px-2 py-0.5 text-xs uppercase tracking-wider text-mist-500">
                      {d.load}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
