import { prisma } from "@/lib/prisma";

export async function getOrganizationMembership(userId: string) {
  return prisma.organizationMember.findFirst({
    where: { userId },
    select: {
      role: true,
      region: true,
      organization: {
        select: {
          id: true,
          name: true,
          inviteCode: true,
        },
      },
    },
  });
}
