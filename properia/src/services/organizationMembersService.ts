import { prisma } from "@/lib/prisma";

export async function getAdminScope(userId: string) {
  const membership = await prisma.organizationMember.findFirst({
    where: { userId },
    select: {
      role: true,
      organizationId: true,
      organization: { select: { name: true } },
    },
  });
  if (!membership) return null;
  if (membership.role !== "ADMIN" && membership.role !== "MANAGER") return null;
  return membership;
}

export async function listOrganizationMembers(organizationId: string) {
  return prisma.organizationMember.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
    },
  });
}

export async function updateMember(
  organizationId: string,
  memberId: string,
  data: { role?: "ADMIN" | "MANAGER" | "AGENT"; region?: string | null }
) {
  const existing = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId },
    select: { id: true },
  });
  if (!existing) return null;
  return prisma.organizationMember.update({
    where: { id: memberId },
    data,
  });
}

export async function removeMember(organizationId: string, memberId: string) {
  const existing = await prisma.organizationMember.findFirst({
    where: { id: memberId, organizationId },
    select: { id: true },
  });
  if (!existing) return null;
  return prisma.organizationMember.delete({ where: { id: memberId } });
}
