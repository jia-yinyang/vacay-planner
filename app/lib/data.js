import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const DATA_PATH = path.join(process.cwd(), "data", "trips.json");
const VALID_CATEGORIES = new Set(["Hotel", "Restaurant", "POI", "Trail", "Misc"]);

function ensureDataDir() {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify({ trips: [] }, null, 2));
  }
}

function readData() {
  ensureDataDir();
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw);
}

function writeData(data) {
  ensureDataDir();
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
}

function buildEmptyDays(startDate, endDate) {
  const days = [];
  if (!startDate || !endDate) return days;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return days;
  }
  let dayNum = 1;
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    days.push({
      label: `Day ${dayNum}`,
      date: d.toISOString().split("T")[0],
      activities: [],
    });
    dayNum++;
  }
  return days;
}

function normalizeActivity(activity = {}) {
  const category = VALID_CATEGORIES.has(activity.category) ? activity.category : "POI";
  const alternates = Array.isArray(activity.alternates)
    ? activity.alternates
        .filter((alt) => alt && typeof alt === "object")
        .map((alt) => ({
          title: typeof alt.title === "string" ? alt.title : "",
          activityTitle: typeof alt.activityTitle === "string" ? alt.activityTitle : "",
          address: typeof alt.address === "string" ? alt.address : "",
          sourceUrl: typeof alt.sourceUrl === "string" ? alt.sourceUrl : "",
        }))
    : [];

  let allTrailsData = null;
  if (activity.allTrailsData && typeof activity.allTrailsData === "object") {
    allTrailsData = {
      difficulty:
        typeof activity.allTrailsData.difficulty === "string"
          ? activity.allTrailsData.difficulty
          : "",
      rating:
        typeof activity.allTrailsData.rating === "string"
          ? activity.allTrailsData.rating
          : "",
      distance:
        typeof activity.allTrailsData.distance === "string"
          ? activity.allTrailsData.distance
          : "",
      elevationGain:
        typeof activity.allTrailsData.elevationGain === "string"
          ? activity.allTrailsData.elevationGain
          : "",
      trailNotes:
        typeof activity.allTrailsData.trailNotes === "string"
          ? activity.allTrailsData.trailNotes
          : "",
    };
  }

  return {
    id: uuidv4(),
    category,
    title: typeof activity.title === "string" ? activity.title : "",
    activityTitle: typeof activity.activityTitle === "string" ? activity.activityTitle : "",
    timeStart: typeof activity.timeStart === "string" ? activity.timeStart : "",
    timeEnd: typeof activity.timeEnd === "string" ? activity.timeEnd : "",
    address: typeof activity.address === "string" ? activity.address : "",
    mapsLink: typeof activity.mapsLink === "string" ? activity.mapsLink : "",
    sourceUrl: typeof activity.sourceUrl === "string" ? activity.sourceUrl : "",
    notes: typeof activity.notes === "string" ? activity.notes : "",
    allTrailsData,
    alternates,
  };
}

// ─── Trip CRUD ───────────────────────────────────────────────

export function getTrips() {
  const data = readData();
  return data.trips.map((t) => {
    const days = Array.isArray(t.days) ? t.days : [];
    return {
      id: t.id,
      title: t.title,
      destination: t.destination,
      startDate: t.startDate,
      endDate: t.endDate,
      coverColor: t.coverColor,
      icon: t.icon || "Compass",
      tag: t.tag || "",
      dayCount: days.length,
      activityCount: days.reduce(
        (sum, d) => sum + (Array.isArray(d.activities) ? d.activities.length : 0),
        0
      ),
    };
  });
}

export function getTripById(id) {
  const data = readData();
  return data.trips.find((t) => t.id === id) || null;
}

export function createTrip({ title, destination, startDate, endDate, coverColor, icon, tag }) {
  const data = readData();
  const days = buildEmptyDays(startDate, endDate);

  const trip = {
    id: uuidv4(),
    title,
    destination,
    startDate,
    endDate,
    coverColor: coverColor || "#d97745",
    icon: icon || "Compass",
    tag: (tag || "").trim(),
    days,
  };

  data.trips.push(trip);
  writeData(data);
  return trip;
}

export function importTripsFromJson(payload) {
  let rawTrips = null;

  if (
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    payload.trip &&
    typeof payload.trip === "object" &&
    !Array.isArray(payload.trip)
  ) {
    rawTrips = [payload.trip];
  } else if (payload && typeof payload === "object" && Array.isArray(payload.trips)) {
    rawTrips = payload.trips;
  } else if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    rawTrips = [payload];
  }

  if (!rawTrips || rawTrips.length === 0) {
    throw new Error("Invalid trip JSON file. Expected a Voyage trip export.");
  }

  const normalizedTrips = rawTrips.map((raw) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("Invalid trip entry inside JSON file.");
    }

    const hasTitle = typeof raw.title === "string" && raw.title.trim().length > 0;
    const hasDays = Array.isArray(raw.days);
    const hasDates =
      typeof raw.startDate === "string" &&
      raw.startDate.trim().length > 0 &&
      typeof raw.endDate === "string" &&
      raw.endDate.trim().length > 0;

    if (!hasTitle || (!hasDays && !hasDates)) {
      throw new Error(
        "Invalid trip JSON structure. Each trip requires a title and days or dates."
      );
    }

    let days;
    if (hasDays) {
      days = raw.days.map((day, idx) => ({
        label:
          day && typeof day.label === "string" && day.label.trim()
            ? day.label.trim()
            : `Day ${idx + 1}`,
        date: day && typeof day.date === "string" ? day.date.trim() : "",
        activities:
          day && Array.isArray(day.activities)
            ? day.activities.filter((a) => a && typeof a === "object").map(normalizeActivity)
            : [],
      }));
    } else {
      days = buildEmptyDays(raw.startDate, raw.endDate);
    }

    const firstDated = days.find((d) => d.date)?.date || "";
    const lastDated = [...days].reverse().find((d) => d.date)?.date || "";

    return {
      id: uuidv4(),
      title: raw.title.trim(),
      destination: typeof raw.destination === "string" ? raw.destination.trim() : "",
      startDate:
        typeof raw.startDate === "string" && raw.startDate.trim()
          ? raw.startDate.trim()
          : firstDated,
      endDate:
        typeof raw.endDate === "string" && raw.endDate.trim()
          ? raw.endDate.trim()
          : lastDated,
      coverColor:
        typeof raw.coverColor === "string" && raw.coverColor.trim()
          ? raw.coverColor.trim()
          : "#d97745",
      icon:
        typeof raw.icon === "string" && raw.icon.trim()
          ? raw.icon.trim()
          : "Compass",
      tag: typeof raw.tag === "string" ? raw.tag.trim().slice(0, 24) : "",
      days: days.length > 0 ? days : [{ label: "Day 1", date: "", activities: [] }],
    };
  });

  const data = readData();
  data.trips.push(...normalizedTrips);
  writeData(data);
  return normalizedTrips;
}

export function updateTrip(id, updates) {
  const data = readData();
  const idx = data.trips.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  // If dates changed, rebuild the days array while preserving existing activities
  if (updates.startDate && updates.endDate) {
    const oldDays = data.trips[idx].days;
    const newDays = [];
    const start = new Date(updates.startDate);
    const end = new Date(updates.endDate);
    let dayNum = 1;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0];
      const existing = oldDays.find((od) => od.date === dateStr);
      newDays.push(
        existing || { label: `Day ${dayNum}`, date: dateStr, activities: [] }
      );
      dayNum++;
    }
    // Re-label
    newDays.forEach((day, i) => (day.label = `Day ${i + 1}`));
    updates.days = newDays;
  }

  data.trips[idx] = { ...data.trips[idx], ...updates };
  writeData(data);
  return data.trips[idx];
}

export function deleteTrip(id) {
  const data = readData();
  data.trips = data.trips.filter((t) => t.id !== id);
  writeData(data);
  return true;
}

// ─── Activity CRUD ───────────────────────────────────────────

export function addActivity(tripId, dayIndex, activity) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  const act = normalizeActivity(activity);

  trip.days[dayIndex].activities.push(act);
  writeData(data);
  return act;
}

export function updateActivity(tripId, dayIndex, activityId, updates) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  const activities = trip.days[dayIndex].activities;
  const idx = activities.findIndex((a) => a.id === activityId);
  if (idx === -1) return null;

  activities[idx] = { ...activities[idx], ...updates };
  writeData(data);
  return activities[idx];
}

export function deleteActivity(tripId, dayIndex, activityId) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  trip.days[dayIndex].activities = trip.days[dayIndex].activities.filter(
    (a) => a.id !== activityId
  );
  writeData(data);
  return true;
}

export function reorderActivities(tripId, dayIndex, orderedIds) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip || !trip.days[dayIndex]) return null;

  const activities = trip.days[dayIndex].activities;
  const reordered = orderedIds
    .map((id) => activities.find((a) => a.id === id))
    .filter(Boolean);

  trip.days[dayIndex].activities = reordered;
  writeData(data);
  return reordered;
}

export function addDay(tripId) {
  const data = readData();
  const trip = data.trips.find((t) => t.id === tripId);
  if (!trip) return null;

  const lastDay = trip.days[trip.days.length - 1];
  let newDate = "";
  if (lastDay && lastDay.date) {
    const d = new Date(lastDay.date);
    d.setDate(d.getDate() + 1);
    newDate = d.toISOString().split("T")[0];
  }

  const day = {
    label: `Day ${trip.days.length + 1}`,
    date: newDate,
    activities: [],
  };

  trip.days.push(day);

  // Update endDate
  if (newDate) {
    trip.endDate = newDate;
  }

  writeData(data);
  return trip;
}
