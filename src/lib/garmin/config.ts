export function garminPersonalKey() {
  return (process.env.GARMIN_PERSONAL_API_KEY || "").trim();
}