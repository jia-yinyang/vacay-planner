export function buildTripExportPayload(trip) {
  return {
    format: "voyage-trip",
    version: 1,
    exportedAt: new Date().toISOString(),
    trip,
  };
}

export function makeSafeTripFilename(title) {
  const slug = (title || "itinerary")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "itinerary"}.voyage.json`;
}

export function downloadTripAsJson(trip) {
  if (!trip) return;
  const payload = buildTripExportPayload(trip);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = makeSafeTripFilename(trip.title);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importTripJsonFile(file) {
  if (!file) {
    throw new Error("No file selected");
  }
  const text = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("File is not valid JSON");
  }

  const res = await fetch("/api/trips/import", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsed),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Failed to import itinerary JSON");
  }
  return data;
}
