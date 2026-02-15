import { prisma } from "@/lib/prisma";

type ConversationScope =
  | { kind: "independent" }
  | { kind: "org-admin"; organizationId: string }
  | { kind: "org-agent"; organizationId: string; userId: string };

export async function resolveConversationScope(userId: string) {
  const membership = await prisma.organizationMember.findFirst({
    where: { userId },
    select: { organizationId: true, role: true },
  });

  if (!membership) {
    return { kind: "independent" } as const;
  }

  if (membership.role === "AGENT") {
    return {
      kind: "org-agent",
      organizationId: membership.organizationId,
      userId,
    } as const;
  }

  return {
    kind: "org-admin",
    organizationId: membership.organizationId,
  } as const;
}

export async function listScopedConversations(
  scope: ConversationScope,
  userId: string
) {
  const where =
    scope.kind === "independent"
      ? { advertiserId: userId, organizationId: null }
      : scope.kind === "org-agent"
        ? { organizationId: scope.organizationId, assignedAgentId: scope.userId }
        : { organizationId: scope.organizationId };

  return prisma.conversation.findMany({
    where: {
      ...where,
      lastClientMessageAt: { not: null },
    },
    orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    include: {
      listing: {
        select: { id: true, title: true, price: true },
      },
      client: {
        select: { id: true, name: true, image: true, email: true },
      },
      assignedAgent: {
        select: { id: true, name: true },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
}
