import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return Response.json(
    { error: "Use /api/uploads/listings/presign para upload via S3." },
    { status: 410 }
  );
}
