import { NextRequest, NextResponse } from "next/server";
import { calculateEstimate } from "../../lib/calculator";
import { WorkloadInput } from "../../config/abesCloud";

export async function POST(req: NextRequest) {
  try {
    const body: WorkloadInput = await req.json();

    if (!Array.isArray(body.trafficCurve) || body.trafficCurve.length !== 24) {
      return NextResponse.json(
        { error: "trafficCurve must be an array of 24 hourly numbers (req/s)." },
        { status: 400 }
      );
    }

    const result = calculateEstimate(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
}
