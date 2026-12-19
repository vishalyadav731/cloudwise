import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    roll_no: "2500320101326",
    problem: 2,
    commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "local",
  });
}
