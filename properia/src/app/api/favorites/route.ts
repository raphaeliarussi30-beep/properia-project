import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ favorites: [] }, { status: 200 });
  }

  const favoriteModel = (prisma as { favorite?: typeof prisma.favorite }).favorite;
  if (!favoriteModel) {
    return Response.json({ favorites: [], error: "Favorites not available" }, { status: 503 });
  }

  const favorites = await favoriteModel.findMany({
    where: { userId: session.user.id },
    select: { listingId: true },
    orderBy: { createdAt: "desc" },
  });

  return Response.json({ favorites: favorites.map((item) => item.listingId) });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { listingId?: string };
  if (!body?.listingId) {
    return Response.json({ error: "Missing listingId" }, { status: 400 });
  }

  const favoriteModel = (prisma as { favorite?: typeof prisma.favorite }).favorite;
  if (!favoriteModel) {
    return Response.json({ error: "Favorites not available" }, { status: 503 });
  }

  await favoriteModel.upsert({
    where: {
      userId_listingId: {
        userId: session.user.id,
        listingId: body.listingId,
      },
    },
    create: {
      userId: session.user.id,
      listingId: body.listingId,
    },
    update: {},
  });

  return Response.json({ ok: true });
}
