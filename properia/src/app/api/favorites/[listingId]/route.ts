import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = {
  params: { listingId: string };
};

export async function DELETE(request: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const listingId = params.listingId;
  if (!listingId) {
    return Response.json({ error: "Missing listingId" }, { status: 400 });
  }

  const favoriteModel = (prisma as { favorite?: typeof prisma.favorite }).favorite;
  if (!favoriteModel) {
    return Response.json({ error: "Favorites not available" }, { status: 503 });
  }

  await favoriteModel.deleteMany({
    where: { userId: session.user.id, listingId },
  });

  return Response.json({ ok: true });
}
