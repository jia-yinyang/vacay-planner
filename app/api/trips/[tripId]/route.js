import { NextResponse } from "next/server";
import { getTripById, updateTrip, deleteTrip, addDay } from "@/app/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const { tripId } = await params;
    const trip = getTripById(tripId);
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }
    return NextResponse.json(trip);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { tripId } = await params;
    const body = await request.json();

    // Handle "add day" action
    if (body.action === "addDay") {
      const trip = addDay(tripId);
      if (!trip) {
        return NextResponse.json({ error: "Trip not found" }, { status: 404 });
      }
      return NextResponse.json(trip);
    }

    const trip = updateTrip(tripId, body);
    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }
    return NextResponse.json(trip);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { tripId } = await params;
    deleteTrip(tripId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
