import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveConversationScope } from "@/services/conversationsService";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_: Request, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const { id } = await params;
  if (!id) {
    return new Response(JSON.stringify({ error: "Id invalido." }), {
      status: 400,
    });
  }

  const scope = await resolveConversationScope(session.user.id);
  let where: Record<string, unknown> = { id };

  if (scope.kind === "independent") {
    where = { id, advertiserId: session.user.id };
  } else if (scope.kind === "org-admin") {
    where = { id, organizationId: scope.organizationId };
  } else {
    where = {
      id,
      organizationId: scope.organizationId,
      assignedAgentId: scope.userId,
    };
  }

  const listing = await prisma.listing.findFirst({
    where,
    select: {
      enrichmentStatus: true,
      enrichmentAttempts: true,
      enrichmentUpdatedAt: true,
      enrichmentError: true,
      aiEmbeddingText: true,
      signals: true,
      poiSummary: true,
    },
  });

  if (!listing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  return Response.json({
    status: listing.enrichmentStatus,
    attempts: listing.enrichmentAttempts,
    updatedAt: listing.enrichmentUpdatedAt,
    error: listing.enrichmentError,
    signals: listing.signals,
    poi: listing.poiSummary,
    embeddingTextPreview: listing.aiEmbeddingText?.slice(0, 250) ?? "",
  });
}
