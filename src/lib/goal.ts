export type GoalKind = "triathlon" | "football" | "run" | "cycle" | "swim" | "strength" | "general";

export type ParsedGoal = {
  original: string;
  kind: GoalKind;
  label: string;
  sports: string[];
  hint: string;
};

function fold(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9+\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasAny(hay: string, needles: string[]) {
  return needles.some((n) => hay.includes(n));
}

export function parseGoal(raw: string): ParsedGoal {
  const original = raw.replace(/\s+/g, " ").trim();
  const f = fold(original);

  if (
    hasAny(f, [
      "triathlon",
      "triatlon",
      "ironman",
      "iron man",
      "70.3",
      "703",
      "half iron",
      "sprint tri",
      "olimpiai tri",
    ])
  ) {
    return {
      original,
      kind: "triathlon",
      label: "Triatlon",
      sports: ["swim", "cycle", "run"],
      hint: "úszás · bringa · futás",
    };
  }
  if (hasAny(f, ["labdarugas", "foci", "football", "soccer", "futball"])) {
    return {
      original,
      kind: "football",
      label: "Labdarúgás",
      sports: ["football", "run", "strength"],
      hint: "pálya · gyorsaság · erő",
    };
  }
  if (hasAny(f, ["kerekpar", "bringa", "cycling", "bike", "biking", "spinning"])) {
    return {
      original,
      kind: "cycle",
      label: "Kerékpár",
      sports: ["cycle", "strength"],
      hint: "állóképesség · erő",
    };
  }
  if (hasAny(f, ["uszas", "swim", "swimming", "open water", "nyiltviz"])) {
    return {
      original,
      kind: "swim",
      label: "Úszás",
      sports: ["swim", "strength"],
      hint: "medence · technika",
    };
  }
  if (hasAny(f, ["ero", "gym", "strength", "sulyzo", "hypertrophy", "powerlift", "edzoterem"])) {
    return {
      original,
      kind: "strength",
      label: "Erőnlét",
      sports: ["strength", "cardio"],
      hint: "súlyzó · core",
    };
  }
  if (
    hasAny(f, [
      "futas",
      "running",
      "run ",
      " marathon",
      "maraton",
      "felmaraton",
      "half marathon",
      "10k",
      "5k",
      "21k",
      "42k",
      "trail",
      "ultratrail",
    ]) ||
    f === "run" ||
    f === "futas"
  ) {
    return {
      original,
      kind: "run",
      label: "Futás",
      sports: ["run", "strength"],
      hint: "állóképesség · tempó",
    };
  }

  const pretty = original
    ? original.charAt(0).toUpperCase() + original.slice(1)
    : "Általános forma";
  return {
    original: original || pretty,
    kind: "general",
    label: pretty,
    sports: ["cardio", "strength"],
    hint: "cél-specifikus mix",
  };
}
