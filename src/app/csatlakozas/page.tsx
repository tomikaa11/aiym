import { DemoButton, ImportForm, SyncButton } from "@/components/actions";
import { Banner, Card, PageTitle } from "@/components/ui";
import { huRelative } from "@/lib/format";
import { GARMIN_AUTO_SYNC_HU } from "@/lib/garmin/schedule";
import { loadCore } from "@/lib/load";

const ENDPOINTS = [
  ["Tevékenységek", "activitylist-service, activity-service, FIT letöltés"],
  ["Napi összesítő", "usersummary-service dailies / steps / stress / hydration"],
  ["Alvás", "sleep-service nightly + összefoglaló"],
  ["HRV", "hrv-service napi és tartomány"],
  ["Pulzus", "wellness dailyHeartRate, zónák"],
  ["Body Battery", "wellness bodyBattery reports"],
  ["SpO₂", "wellness spo2acclimation"],
  ["VO₂max / fitness kor", "metrics-service, fitnessage-service"],
  ["Testsúly", "weight-service"],
  ["Profil", "userprofile-service"],
];

export default async function Page() {
  const core = await loadCore();
  if (!core.session.signedIn) return null;
  const live = Boolean(core.status?.personalEnv);
  const last = core.account?.last_sync_at;
  return (
    <>
      <PageTitle kicker="Beállítás" title="Garmin csatlakozás" />
      {live ? (
        <Banner tone="live" title="Personal API kulcs be van kötve">
          A Garmin Personal API kulcs az App Secrets-ből jön. Utolsó sikeres szinkron:{" "}
          {last ? huRelative(last) : "még nem volt"}. Automatikus frissítés {GARMIN_AUTO_SYNC_HU}.
          {core.account?.last_error ? ` ${core.account.last_error}` : ""}
        </Banner>
      ) : (
        <Banner tone="warn" title="Ezen a gépen nincs Garmin kulcs">
          A live adat a közzétett appban megy, ahol a GARMIN_PERSONAL_API_KEY már be van kötve. Új kulcsot a
          Garmin Connect → Beállítások →{" "}
          <a
            className="text-aqua-300 underline"
            href="https://connect.garmin.com/app/settings/personalApiToken"
            target="_blank"
            rel="noreferrer"
          >
            Personal API Key
          </a>{" "}
          oldalon hozhatsz létre, majd az{" "}
          <a
            className="text-aqua-300 underline"
            href="https://cursor.com/dashboard/apps/security/secrets"
            target="_blank"
            rel="noreferrer"
          >
            Apps → App Secrets
          </a>{" "}
          felületen mentheted. Ide a chatbe ne másold.
        </Banner>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-medium">Szinkron a Garmin Connecttel</h2>
          <p className="mb-4 text-sm text-mist-400">
            A Personal API 24 órás tokent ad a kulcsból, majd lekéri a wellness- és edzésadatokat (lépés, alvás,
            HRV, Body Battery, tevékenységek, testsúly). Automatikus szinkron {GARMIN_AUTO_SYNC_HU} nyitott
            appban, és háttérben is, ha a hoszt futtatja. A gombbal bármikor indíthatsz kézi frissítést. Ha a
            szinkron hibázik vagy elakad, a fejléc alatt figyelmeztetés jelenik meg.
          </p>
          <SyncButton />
        </Card>
        <Card>
          <h2 className="mb-2 font-medium">Helyi minta vagy import</h2>
          <p className="mb-4 text-sm text-mist-400">
            A fejlesztői előnézetben a kulcs nincs a VM-en. Mintaadatokkal azonnal nézhető a felület, vagy
            tölts fel FIT / GPX / CSV exportot.
          </p>
          <div className="flex flex-col gap-4">
            <DemoButton />
            <ImportForm />
            <a className="text-sm text-aqua-300" href="/mintak/garmin-export-minta.csv" download>
              Minta CSV letöltése
            </a>
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="mb-3 font-medium">Personal API lefedettség</h2>
        <ul className="divide-y divide-ink-600 text-sm">
          {ENDPOINTS.map(([name, detail]) => (
            <li key={name} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{name}</span>
              <span className="text-mist-500">{detail}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-mist-500">
          Nem érhető el Personal API-n: más felhasználók adatai, partner Health push, ECG nyers jel,
          LiveTrack, Connect IQ. A női egészség végpontokat szándékosan nem kérjük. Az edzésterv a
          terhelés/alvás/HRV alapján, szabálymotorral készül — nem orvosi tanács.
        </p>
      </Card>
    </>
  );
}
