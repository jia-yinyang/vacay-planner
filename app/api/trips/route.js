import { NextResponse } from "next/server";
import { getTrips, createTrip } from "@/app/lib/data";

export async function GET() {
  try {
    const trips = getTrips();
    return NextResponse.json(trips);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { title, destination, startDate, endDate, coverColor } = body;

    if (!title || !startDate || !endDate) {
      return NextResponse.json(
        { error: "title, startDate, and endDate are required" },
        { status: 400 }
      );
    }

    const trip = createTrip({ title, destination, startDate, endDate, coverColor });
    return NextResponse.json(trip, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
