import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: Params) {
  const resolvedParams = await params;
  const id = resolvedParams?.id;
  if (!id) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const visits = await prisma.visit.findMany({
    where: {
      listingId: id,
      ...(status ? { status } : {}),
    },
    select: { scheduledAt: true, status: true },
    orderBy: { scheduledAt: "asc" },
  });

  return Response.json({
    visits: visits.map((visit) => ({
      scheduledAt: visit.scheduledAt.toISOString(),
      status: visit.status,
    })),
  });
}
