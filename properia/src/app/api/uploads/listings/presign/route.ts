import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildListingImageKey, createPresignedUpload } from "@/lib/uploads/s3";
import crypto from "node:crypto";

export const runtime = "nodejs";

type PresignRequest = {
  listingId?: string;
  files?: Array<{ name: string; type: string }>;
};

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const body = (await request.json()) as PresignRequest;
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length) {
    return new Response(JSON.stringify({ error: "Nenhum arquivo." }), {
      status: 400,
    });
  }

  const listingId = body.listingId ?? crypto.randomUUID();

  const validListing = await prisma.listing.findFirst({
    where: { id: listingId, advertiserId: session.user.id },
    select: { id: true },
  });

  if (body.listingId && !validListing) {
    return new Response(JSON.stringify({ error: "Imovel nao encontrado." }), {
      status: 404,
    });
  }

  try {
    const results = await Promise.all(
      files.map(async (file) => {
        const key = buildListingImageKey(listingId, file.name);
        const presigned = await createPresignedUpload({
          key,
          contentType: file.type || "image/jpeg",
        });
        return {
          key: presigned.key,
          uploadUrl: presigned.uploadUrl,
          cdnUrl: presigned.cdnUrl,
        };
      })
    );

    return Response.json({ listingId, items: results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erro ao gerar upload.";
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
