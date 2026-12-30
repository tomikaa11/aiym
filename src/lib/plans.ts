import { huNumber } from "./format";
import type { ParsedGoal } from "./goal";
import type { PlanWeek, Snapshot } from "./types";

type Load = PlanWeek["days"][number]["load"];
type Phase = "recovery" | "build" | "maintain";

function d(day: string, sport: string, title: string, detail: string, load: Load) {
  return { day, sport, title, detail, load };
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, a: number, b: number) {
  return Math.min(b, Math.max(a, n));
}

export function phaseFrom(snap: Snapshot): Phase {
  if (snap.tsb < -18 || (snap.hrvTrend === "csökkenő" && snap.sleepAvg < 6.8)) return "recovery";
  if (snap.tsb > -8 && snap.sleepScore >= 75) return "build";
  return "maintain";
}

export const phaseLabel: Record<Phase, string> = {
  recovery: "Regeneráció, alacsonyabb volumen",
  build: "Fejlesztő blokk",
  maintain: "Stabilizálás, minőségi kulcsedzések",
};

function weekMul(week: number, phase: Phase) {
  const base = week === 4 ? 0.7 : week === 3 ? 1.08 : 0.92 + week * 0.04;
  return phase === "recovery" ? base * 0.82 : phase === "build" ? base * 1.06 : base;
}

function runBaseKm(snap: Snapshot) {
  return snap.weekKm >= 12 ? snap.weekKm : 28;
}

function garminLine(snap: Snapshot) {
  const sports = snap.sports.length ? snap.sports.join(", ") : "nincs friss tevékenység";
  return `Garmin: CTL ${huNumber(snap.ctl, 0)}, ATL ${huNumber(snap.atl, 0)}, TSB ${huNumber(snap.tsb, 1)}. HRV ${huNumber(snap.hrv, 0)} ms (${snap.hrvTrend}), alvás ${huNumber(snap.sleepAvg, 1)} óra, heti ${huNumber(snap.weekKm, 0)} km. Utóbbi sportok: ${sports}.`;
}

function triathlonWeek(week: number, phase: Phase, snap: Snapshot): PlanWeek {
  const m = weekMul(week, phase);
  const swimM = Math.round(clamp(1800 * m, 1200, 3600) / 50) * 50;
  const bikeMin = Math.round(clamp(90 * m, 50, 180));
  const longRun = round1(clamp(runBaseKm(snap) * 0.32 * m, 8, 22));
  const easyRun = round1(clamp(runBaseKm(snap) * 0.18 * m, 5, 12));
  const recovery = phase === "recovery" || week === 4;
  const brickRun = recovery ? 12 : 15 + week * 5;

  return {
    week,
    focus:
      week === 4
        ? "Levezető hét, frissesség a három számban"
        : week === 1 && phase === "recovery"
          ? "Alacsony terhelés, úszástechnika"
          : "Úszás + bringa + futás, brick a hétvégén",
    days: [
      d(
        "Hétfő",
        "swim",
        `Technika ${swimM} m`,
        recovery
          ? "4×100 m bemelegítés, fókusz: csípőforgás és belégzés. Pulzus Z2."
          : "200 m bemelegítés, 8×50 m drill, 8×100 m egyenletes, 200 m levezetés.",
        "könnyű",
      ),
      d(
        "Kedd",
        "cycle",
        recovery ? `Z2 bringa ${Math.round(bikeMin * 0.7)} perc` : `Z2 bringa ${bikeMin} perc`,
        "Kadencia 85–95. Beszélgetős tempó, nyeregpozíció ellenőrzés.",
        recovery ? "könnyű" : "közepes",
      ),
      d(
        "Szerda",
        "run",
        recovery ? `Sima ${easyRun} km` : week === 3 ? "Küszöb 3×8 perc" : `Fartlek ${easyRun} km`,
        recovery
          ? "Laza lépés, formára figyelve. Ha TSB nagyon negatív, sétával vegyítve."
          : "3 km bemelegítés, minőség a közepén, 2 km levezetés. Pulzus a küszöb körül vagy alatt.",
        recovery ? "könnyű" : "nehéz",
      ),
      d(
        "Csütörtök",
        "swim",
        recovery ? `Nyíltvíz-utánzat ${Math.round(swimM * 0.85)} m` : `Intervall ${swimM + 400} m`,
        recovery
          ? "Hosszú lehúzások, kétütemű légzés váltva. Ne hajszold a tempót."
          : "6×100 m küszöb, 20 mp pihenő, 4×50 m sprint, 200 m easy.",
        recovery ? "könnyű" : "közepes",
      ),
      d(
        "Péntek",
        "strength",
        "Core + csípő 35 perc",
        "Guggolás, felhúzás könnyű, plank, egy lábas munka. Nem kimerítő, a hétvégi brick miatt.",
        "könnyű",
      ),
      d(
        "Szombat",
        "cycle",
        recovery
          ? `Hosszú bringa ${Math.round(bikeMin * 0.9)} perc`
          : `Brick: ${Math.round(bikeMin * 1.15)} perc bringa + ${brickRun} perc futás`,
        recovery
          ? "Egyenletes Z2, táplálkozás gyakorlás 20 percenként."
          : "Bringa Z2–Z3, leszállás után azonnal laza futás. Gyakorold az átállást.",
        week === 4 ? "közepes" : "nehéz",
      ),
      d(
        "Vasárnap",
        "run",
        week === 4 ? "Pihenő vagy 30 perc séta" : `Hosszú futás ${longRun} km`,
        week === 4
          ? "Alvás 7.5+ óra. Ha Body Battery <40, teljes pihenő."
          : "Z2, utolsó 15 perc kicsit gyorsabb. Hidratálás, ha tegnap brick volt.",
        week === 4 ? "pihenő" : "közepes",
      ),
    ],
  };
}

function footballWeek(week: number, phase: Phase, snap: Snapshot): PlanWeek {
  const recovery = phase === "recovery" || week === 4;
  const easy = round1(clamp((snap.weekKm || 20) * 0.15, 4, 8));

  return {
    week,
    focus:
      week === 4
        ? "Frissesség, rövid aktivációk"
        : week === 1 && phase === "recovery"
          ? "Regeneráció, izomegyensúly"
          : "Gyorsaság, agilitás, pályaállóképesség",
    days: [
      d(
        "Hétfő",
        "walk",
        recovery ? "Teljes pihenő vagy 30 perc séta" : "Regeneráló kocogás + mobilizáció",
        `Alacsony intenzitás, ${easy} km max. Csípő, boka, csukló. Alvásvédelem a Garmin HRV alapján.`,
        recovery ? "pihenő" : "könnyű",
      ),
      d(
        "Kedd",
        "football",
        recovery ? "SAQ könnyű 30 perc" : "Gyorsaság + SAQ 50 perc",
        recovery
          ? "Létra, oldalzúgás, 4×20 m skip. Nincs sprint maxon."
          : "10 perc bemelegítés, 6×20 m gyorsulás, 8× iránymódosítás, 4×30 m sprint. Teljes megállás a sorozatok között.",
        recovery ? "könnyű" : "nehéz",
      ),
      d(
        "Szerda",
        "strength",
        "Alsótest + plyo 40 perc",
        "Guggolás 3×6, kitörés, box jump 3×5, nordic hajlítás. Core záró.",
        "közepes",
      ),
      d(
        "Csütörtök",
        "football",
        recovery ? "Labdás technika 40 perc" : "Kisjáték / 4v4 állóképesség",
        recovery
          ? "Átadások, első érintés, kapura lövés tempó nélkül."
          : "3×8 perc kisjáték, 2 perc pihenő. Magas intenzitás, rövid távok.",
        recovery ? "könnyű" : "nehéz",
      ),
      d(
        "Péntek",
        "run",
        "Aktiváló aerob 30 perc",
        "Könnyű kocogás, 4×15 mp stride. Nem fáradsz el a szombati játék előtt.",
        "könnyű",
      ),
      d(
        "Szombat",
        "football",
        week === 4 ? "Rövid edzőmeccs 45 perc" : "Meccs / 11v11 szimuláció",
        week === 4
          ? "Csak 2×20 perc, teljes pihenők. Technikai fókusz."
          : "Meccsintenzitás. Utána 10 perc levezetés, fehérje + alvás.",
        week === 4 ? "közepes" : "nehéz",
      ),
      d(
        "Vasárnap",
        "walk",
        "Pihenő",
        "Ha a Garmin Body Battery alacsony, semmi sport. Nyújtás opcionális.",
        "pihenő",
      ),
    ],
  };
}

function runWeek(week: number, phase: Phase, snap: Snapshot): PlanWeek {
  const m = weekMul(week, phase);
  const vol = runBaseKm(snap) * m;
  const longKm = round1(clamp(vol * 0.35, 10, 32));
  const easy = round1(clamp(vol * 0.18, 6, 14));
  const recovery = phase === "recovery" || week === 4;

  return {
    week,
    focus:
      week === 4
        ? "Levezető hét, friss láb"
        : week === 1 && phase === "recovery"
          ? "Alacsony kilométer, alvásvédelem"
          : "Minőségi tempó + hosszú futás",
    days: [
      d("Hétfő", "walk", "Pihenő vagy 40 perc séta", "Ha HRV csökkenő, teljes pihenő.", "pihenő"),
      d(
        "Kedd",
        "run",
        recovery ? "Fartlek 8×1 perc" : week >= 3 ? "Intervall 6×800 m" : "Intervall 5×800 m",
        recovery
          ? "Z2 alap, rövid felgyorsítások. Pulzus a küszöb alatt."
          : "3 km bemelegítés, 800 m 5K tempó, 90 mp kocogás, 2 km levezetés.",
        recovery ? "könnyű" : "nehéz",
      ),
      d("Szerda", "run", `Sima ${easy} km`, "Beszélgetős Z2. Lépésfrekvencia 170+.", "könnyű"),
      d(
        "Csütörtök",
        "run",
        recovery ? `Sima ${easy} km` : "Küszöb 3×8 perc",
        recovery ? "Laza, technikai fókusz." : "Küszöb környéke, 3 perc kocogás a sorozatok között.",
        recovery ? "könnyű" : "nehéz",
      ),
      d(
        "Péntek",
        "strength",
        "Erőnlét 35 perc",
        "Guggolás, felhúzás, vádli, core. 3×6–8, kontrollált.",
        "közepes",
      ),
      d(
        "Szombat",
        "run",
        `Hosszú futás ${longKm} km`,
        "Utolsó 20% célverseny-tempó közeli, előtte Z2. Táplálkozás gyakorlás.",
        week === 4 ? "közepes" : "nehéz",
      ),
      d("Vasárnap", "walk", "Pihenő", "Alvás 7.5+ óra. Body Battery <40 → semmi edzés.", "pihenő"),
    ],
  };
}

function cycleWeek(week: number, phase: Phase): PlanWeek {
  const m = weekMul(week, phase);
  const z2 = Math.round(clamp(90 * m, 60, 180));
  const longRide = Math.round(clamp(150 * m, 90, 240));
  const recovery = phase === "recovery" || week === 4;

  return {
    week,
    focus: week === 4 ? "Levezető, rövid pörgetések" : "Z2 alap + egy minőségi nap",
    days: [
      d("Hétfő", "walk", "Pihenő", "Lábfrissítés, rövid séta.", "pihenő"),
      d(
        "Kedd",
        "cycle",
        recovery ? `Z2 ${Math.round(z2 * 0.75)} perc` : "Intervall 5×5 perc",
        recovery ? "Egyenletes pörgetés, 90 rpm." : "5 perc küszöb, 3 perc easy. 15 perc be/le.",
        recovery ? "könnyű" : "nehéz",
      ),
      d("Szerda", "cycle", `Z2 ${z2} perc`, "Beszélgetős, nyeregben maradsz.", "könnyű"),
      d("Csütörtök", "strength", "Erő 30 perc", "Guggolás, felhúzás, core — könnyű, nem kimerítő.", "könnyű"),
      d("Péntek", "cycle", `Z2 ${Math.round(z2 * 0.7)} perc`, "Rövid, laza.", "könnyű"),
      d(
        "Szombat",
        "cycle",
        `Hosszú ${longRide} perc`,
        week === 4 ? "Rövidebb, egyenletes." : "Táplálkozás 20 percenként, Z2–Z3 hullám.",
        week === 4 ? "közepes" : "nehéz",
      ),
      d("Vasárnap", "walk", "Pihenő", "Alvás, ha HRV esik, semmi bringa.", "pihenő"),
    ],
  };
}

function swimWeek(week: number, phase: Phase): PlanWeek {
  const m = weekMul(week, phase);
  const main = Math.round(clamp(2500 * m, 1600, 4000) / 50) * 50;
  const recovery = phase === "recovery" || week === 4;

  return {
    week,
    focus: week === 4 ? "Rövidebb, technika" : "Térfogat + egy gyors nap",
    days: [
      d("Hétfő", "swim", `Technika ${Math.round(main * 0.7)} m`, "Drill: catch, belégzés, csípő.", "könnyű"),
      d(
        "Kedd",
        "swim",
        recovery ? `Egyenletes ${main} m` : `Intervall ${main + 300} m`,
        recovery ? "Hosszú lehúzás, 10–15 mp pihenő." : "8×100 m küszöb, 20 mp pihenő.",
        recovery ? "könnyű" : "nehéz",
      ),
      d("Szerda", "strength", "Váll + core 30 perc", "Gumikötél, plank, nem túlterhelt váll.", "könnyű"),
      d("Csütörtök", "swim", `Pull/kick ${Math.round(main * 0.85)} m`, "Deszka + pull buoy váltva.", "közepes"),
      d("Péntek", "walk", "Pihenő", "Vállnyugalom.", "pihenő"),
      d(
        "Szombat",
        "swim",
        recovery ? `Nyíltvíz-utánzat ${main} m` : `Hosszú ${Math.round(main * 1.15)} m`,
        "Kevesebb megállás, kétütemű légzés.",
        week === 4 ? "közepes" : "nehéz",
      ),
      d("Vasárnap", "walk", "Pihenő", "Alvás 7.5+ óra.", "pihenő"),
    ],
  };
}

function strengthWeek(week: number, phase: Phase): PlanWeek {
  const recovery = phase === "recovery" || week === 4;
  return {
    week,
    focus: week === 4 ? "Deload, technika" : "Teljes test, progresszió",
    days: [
      d(
        "Hétfő",
        "strength",
        recovery ? "Alsótest könnyű" : "Alsótest nehéz",
        recovery ? "Guggolás 3×5 RPE 6." : "Guggolás 4×5, felhúzás 3×5, vádli.",
        recovery ? "könnyű" : "nehéz",
      ),
      d("Kedd", "cardio", "Z2 30 perc", "Bringán vagy futva, beszélgetős.", "könnyű"),
      d(
        "Szerda",
        "strength",
        recovery ? "Felsőtest könnyű" : "Felsőtest nyomás/húzás",
        "Fekvenyomás vagy fekvőtámasz, evezés, húzódzkodás, váll.",
        recovery ? "könnyű" : "közepes",
      ),
      d("Csütörtök", "walk", "Pihenő", "Mobilitás 15 perc opcionális.", "pihenő"),
      d("Péntek", "strength", "Teljes test 40 perc", "Komplexek, core, egy lábas.", "közepes"),
      d("Szombat", "cardio", "Z2 40 perc vagy túra", "Aktív regeneráció.", "könnyű"),
      d("Vasárnap", "walk", "Pihenő", "Alvás, ha TSB nagyon negatív, semmi súlyzó.", "pihenő"),
    ],
  };
}

function generalWeek(week: number, phase: Phase, goal: ParsedGoal): PlanWeek {
  const name = goal.label;
  const recovery = phase === "recovery" || week === 4;
  return {
    week,
    focus:
      week === 4
        ? `Levezető — ${name}`
        : recovery
          ? `Alapozás — ${name}`
          : `Fejlesztés — ${name}`,
    days: [
      d(
        "Hétfő",
        "strength",
        `${name} — erő / stabilitás 40 perc`,
        "A célsporthoz közeli izomcsoportok, 3×8, kontrollált. Core záró.",
        "közepes",
      ),
      d(
        "Kedd",
        "cardio",
        recovery ? "Z2 35 perc" : `${name} — technika 50 perc`,
        recovery
          ? "Könnyű aerob, pulzus beszélgetős."
          : "Célsport-specifikus készség: ismétlések, rövid szünetek, minőség.",
        recovery ? "könnyű" : "közepes",
      ),
      d("Szerda", "walk", "Pihenő vagy mobilizáció", "Ha a Garmin HRV esik, teljes pihenő.", recovery ? "pihenő" : "könnyű"),
      d(
        "Csütörtök",
        "cardio",
        recovery ? `Könnyű ${name} 30 perc` : `${name} — intenzív 45 perc`,
        recovery ? "Játékos, alacsony RPE." : "Rövid intervallok vagy mérkőzés-szerű blokkok.",
        recovery ? "könnyű" : "nehéz",
      ),
      d("Péntek", "strength", "Felsőtest + core 30 perc", "Váll, hát, plank. Nem kimerítő.", "könnyű"),
      d(
        "Szombat",
        "cardio",
        week === 4 ? `Rövid ${name} 40 perc` : `${name} — hosszú / játék 70 perc`,
        "A hét fő terhelése. Utána fehérje és alvás.",
        week === 4 ? "közepes" : "nehéz",
      ),
      d("Vasárnap", "walk", "Pihenő", "7.5+ óra alvás. Body Battery <40 → semmi edzés.", "pihenő"),
    ],
  };
}

function weeksFor(goal: ParsedGoal, snap: Snapshot, phase: Phase): PlanWeek[] {
  return [1, 2, 3, 4].map((week) => {
    switch (goal.kind) {
      case "triathlon":
        return triathlonWeek(week, phase, snap);
      case "football":
        return footballWeek(week, phase, snap);
      case "run":
        return runWeek(week, phase, snap);
      case "cycle":
        return cycleWeek(week, phase);
      case "swim":
        return swimWeek(week, phase);
      case "strength":
        return strengthWeek(week, phase);
      default:
        return generalWeek(week, phase, goal);
    }
  });
}

export function generatePlan(snap: Snapshot, goal: ParsedGoal): { title: string; summary: string; weeks: PlanWeek[] } {
  const phase = phaseFrom(snap);
  const weeks = weeksFor(goal, snap, phase);
  return {
    title: `4 hetes terv — ${goal.label}`,
    summary: `Cél: „${goal.original}” → ${goal.label} (${goal.hint}). Blokk: ${phaseLabel[phase]}. ${garminLine(snap)} Szabályalapú edzőmotor, modell nélkül.`,
    weeks,
  };
}
