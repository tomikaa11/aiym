import { loadCore } from "@/lib/load";
import { Shell } from "./shell";

export async function AppFrame({ children }: { children: React.ReactNode }) {
  const core = await loadCore();
  if (!core.session.signedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8 text-center">
        <div>
          <div className="tracking-[0.2em] text-aqua-300">SPORTFORMA</div>
          <p className="mt-4 text-mist-300">A privát app Grok Build-bejelentkezést igényel.</p>
        </div>
      </div>
    );
  }
  const live = Boolean(core.status?.personalEnv || core.account?.mode === "personal");
  return (
    <Shell name={core.session.name} garminLive={live} simulated={core.session.simulated}>
      {children}
    </Shell>
  );
}
