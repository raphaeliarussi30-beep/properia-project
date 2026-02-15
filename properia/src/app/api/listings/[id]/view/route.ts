import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { incrementListingViewCountUnique } from "@/services/listingsService";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: listingId } = await context.params;
  if (!listingId) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const session = await getServerSession(authOptions);
  const cookieStore = await cookies();
  let viewerKey = session?.user?.id ? `user:${session.user.id}` : null;
  const existingCookie = cookieStore.get("properia_viewer")?.value ?? null;

  if (!viewerKey) {
    viewerKey =
      existingCookie ??
      `anon:${typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`}`;
  }

  const created = await incrementListingViewCountUnique(listingId, viewerKey);
  const response = NextResponse.json({ created });

  if (!session?.user?.id && !existingCookie) {
    response.cookies.set("properia_viewer", viewerKey, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return response;
}
