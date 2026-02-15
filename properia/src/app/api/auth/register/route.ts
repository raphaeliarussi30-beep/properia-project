import { randomBytes } from "crypto";
import { hash } from "bcryptjs";

import { prisma } from "@/lib/prisma";

type RegisterPayload = {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  advertiserType?: "independent" | "organization" | "join";
  organizationName?: string;
  inviteCode?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterPayload;
    const name = body.name?.trim();
    const email = body.email?.toLowerCase().trim();
    const password = body.password ?? "";
    const requestedRole = body.role === "ADVERTISER" ? "ADVERTISER" : "CLIENT";
    const advertiserType =
      requestedRole === "ADVERTISER"
        ? body.advertiserType ?? "independent"
        : "client";

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "Email e senha obrigatorios." }),
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return new Response(
        JSON.stringify({ error: "A senha precisa ter ao menos 8 caracteres." }),
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return new Response(JSON.stringify({ error: "Email ja cadastrado." }), {
        status: 409,
      });
    }

    const hashedPassword = await hash(password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name,
          email,
          hashedPassword,
          role: requestedRole,
        },
      });

      if (requestedRole === "ADVERTISER" && advertiserType === "organization") {
        const organizationName = body.organizationName?.trim();
        if (!organizationName) {
          throw new Error("ORG_NAME_REQUIRED");
        }
        const organization = await createOrganization(tx, organizationName);
        await tx.organizationMember.create({
          data: {
            organizationId: organization.id,
            userId: createdUser.id,
            role: "ADMIN",
          },
        });
      }

      if (requestedRole === "ADVERTISER" && advertiserType === "join") {
        const inviteCode = body.inviteCode?.trim();
        if (!inviteCode) {
          throw new Error("INVITE_REQUIRED");
        }
        const organization = await tx.organization.findFirst({
          where: {
            OR: [{ inviteCode }, { managerInviteCode: inviteCode }],
          },
        });
        if (!organization) {
          throw new Error("INVITE_INVALID");
        }
        const role =
          organization.managerInviteCode === inviteCode ? "MANAGER" : "AGENT";
        await tx.organizationMember.create({
          data: {
            organizationId: organization.id,
            userId: createdUser.id,
            role,
          },
        });
      }

      return createdUser;
    });

    return new Response(
      JSON.stringify({ id: user.id, email: user.email, name: user.name }),
      { status: 201 }
    );
  } catch (error) {
    if (String(error).includes("ORG_NAME_REQUIRED")) {
      return new Response(
        JSON.stringify({ error: "Nome da imobiliaria obrigatorio." }),
        { status: 400 }
      );
    }
    if (String(error).includes("INVITE_REQUIRED")) {
      return new Response(
        JSON.stringify({ error: "Codigo de convite obrigatorio." }),
        { status: 400 }
      );
    }
    if (String(error).includes("INVITE_INVALID")) {
      return new Response(
        JSON.stringify({ error: "Codigo de convite invalido." }),
        { status: 404 }
      );
    }
    console.error("Register error:", error);
    const details =
      process.env.NODE_ENV === "development" ? String(error) : undefined;
    return new Response(
      JSON.stringify({ error: "Erro interno ao criar conta.", details }),
      { status: 500 }
    );
  }
}

async function createOrganization(tx: typeof prisma, name: string) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const inviteCode = randomBytes(3).toString("hex").toUpperCase();
    const managerInviteCode = randomBytes(3).toString("hex").toUpperCase();
    try {
      return await tx.organization.create({
        data: { name, inviteCode, managerInviteCode },
      });
    } catch (error) {
      if (String(error).includes("P2002")) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("INVITE_GENERATION_FAILED");
}
