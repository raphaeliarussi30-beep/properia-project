import { mkdir, writeFile } from "fs/promises";
import path from "path";

import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return new Response(JSON.stringify({ error: "Arquivo invalido." }), {
      status: 400,
    });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return new Response(JSON.stringify({ error: "Formato nao suportado." }), {
      status: 400,
    });
  }

  if (file.size > MAX_SIZE) {
    return new Response(JSON.stringify({ error: "Arquivo muito grande." }), {
      status: 400,
    });
  }

  const ext = path.extname(file.name) || ".jpg";
  const fileName = `${session.user.id}-${Date.now()}${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "avatars");
  await mkdir(uploadDir, { recursive: true });

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const filePath = path.join(uploadDir, fileName);
  await writeFile(filePath, buffer);

  const url = `/uploads/avatars/${fileName}`;
  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { image: url },
    select: { id: true, image: true },
  });

  return Response.json({ url: user.image });
}
