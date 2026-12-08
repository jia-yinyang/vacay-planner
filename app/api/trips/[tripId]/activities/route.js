import { NextResponse } from "next/server";
import {
  addActivity,
  updateActivity,
  deleteActivity,
  reorderActivities,
} from "@/app/lib/data";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    const { tripId } = await params;
    const body = await request.json();
    const { dayIndex, ...activityData } = body;

    if (dayIndex === undefined) {
      return NextResponse.json({ error: "dayIndex is required" }, { status: 400 });
    }

    const activity = addActivity(tripId, dayIndex, activityData);
    if (!activity) {
      return NextResponse.json({ error: "Trip or day not found" }, { status: 404 });
    }
    return NextResponse.json(activity, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { tripId } = await params;
    const body = await request.json();
    const { dayIndex, activityId, ...updates } = body;

    if (dayIndex === undefined || !activityId) {
      return NextResponse.json(
        { error: "dayIndex and activityId are required" },
        { status: 400 }
      );
    }

    const activity = updateActivity(tripId, dayIndex, activityId, updates);
    if (!activity) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }
    return NextResponse.json(activity);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { tripId } = await params;
    const { searchParams } = new URL(request.url);
    const dayIndex = parseInt(searchParams.get("dayIndex"), 10);
    const activityId = searchParams.get("activityId");

    if (isNaN(dayIndex) || !activityId) {
      return NextResponse.json(
        { error: "dayIndex and activityId are required" },
        { status: 400 }
      );
    }

    deleteActivity(tripId, dayIndex, activityId);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { tripId } = await params;
    const body = await request.json();
    const { dayIndex, orderedIds } = body;

    if (dayIndex === undefined || !orderedIds) {
      return NextResponse.json(
        { error: "dayIndex and orderedIds are required" },
        { status: 400 }
      );
    }

    const result = reorderActivities(tripId, dayIndex, orderedIds);
    if (!result) {
      return NextResponse.json({ error: "Trip or day not found" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
