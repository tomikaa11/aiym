export const NAV = [
  { href: "/", label: "Áttekintés", short: "Otthon" },
  { href: "/tevekenysegek", label: "Tevékenységek", short: "Edzések" },
  { href: "/edzesterheles", label: "Edzésterhelés", short: "Terhelés" },
  { href: "/pulzus", label: "Pulzus és HRV", short: "HRV" },
  { href: "/alvas", label: "Alvás", short: "Alvás" },
  { href: "/keszultseg", label: "Body Battery", short: "Battery" },
  { href: "/lepesek", label: "Lépések", short: "Lépés" },
  { href: "/egeszseg", label: "Egészségi mutatók", short: "Egészség" },
  { href: "/edzesterv", label: "Edzésterv", short: "Terv" },
  { href: "/betekintesek", label: "Betekintések", short: "AI" },
  { href: "/csatlakozas", label: "Garmin csatlakozás", short: "Garmin" },
];

export function navActive(path: string, href: string) {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}
