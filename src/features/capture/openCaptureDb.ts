export async function openCaptureDb() {
  const { openDatabaseAsync } = await import("expo-sqlite");
  return openDatabaseAsync("zenny_captures.db");
}
