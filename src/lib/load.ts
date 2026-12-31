import { currentViewer, displayName, ownerKey } from "./auth";
import { garminStatus } from "./garmin/bind";
import {
  counts,
  getAccount,
  listPlanPair,
  listActivities,
  listBody,
  listDailies,
  listHrv,
  listInsights,
  listRaces,
  listSleeps,
  trainingLoadSeries,
} from "./queries";

export async function loadSession() {
  const identity = await currentViewer();
  if (!identity.verified) {
    return { signedIn: false as const, identity, owner: "", name: "", simulated: false };
  }
  return {
    signedIn: true as const,
    identity,
    owner: ownerKey(identity),
    name: displayName(identity),
    simulated: Boolean(identity.simulated),
  };
}

export async function loadCore() {
  const session = await loadSession();
  if (!session.signedIn) return { session, empty: true as const };
  const [account, tally, status] = await Promise.all([
    getAccount(session.owner, session.identity),
    counts(session.owner),
    garminStatus(session.owner, session.identity),
  ]);
  return { session, account, tally, status, empty: false as const };
}

export async function loadDashboard() {
  const core = await loadCore();
  if (!core.session.signedIn) return { ...core, ready: false as const };
  const owner = core.session.owner;
  const [dailies, sleeps, hrv, activities, load, insights, races, plans, body] = await Promise.all([
    listDailies(owner, 42),
    listSleeps(owner, 21),
    listHrv(owner, 21),
    listActivities(owner, 80),
    trainingLoadSeries(owner, 42),
    listInsights(owner),
    listRaces(owner),
    listPlanPair(owner),
    listBody(owner),
  ]);
  const plan = plans.generated ?? plans.manual;
  return { ...core, ready: true as const, dailies, sleeps, hrv, activities, load, insights, races, plan, body };
}
