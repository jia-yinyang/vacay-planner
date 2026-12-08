import { NextResponse } from "next/server";
import { importTripsFromJson } from "@/app/lib/data";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const trips = importTripsFromJson(body);
    return NextResponse.json(
      { trips, count: trips.length },
      { status: 201 }
    );
  } catch (err) {
    const msg = err?.message || "Failed to import trip JSON";
    const status = msg.startsWith("Invalid trip") ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
