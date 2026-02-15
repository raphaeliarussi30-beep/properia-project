import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { sendPriceAlertEmail } from "@/lib/mailer";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const isDevBypass =
    request.headers.get("x-dev-test") === "true" &&
    process.env.NODE_ENV !== "production";

  let recipientEmail = session?.user?.email ?? null;
  let recipientName = session?.user?.name ?? null;

  if (!recipientEmail && isDevBypass) {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      name?: string;
    };
    recipientEmail =
      body.email ??
      process.env.SMTP_FROM_EMAIL ??
      process.env.SMTP_USER ??
      null;
    recipientName = body.name ?? null;
  }

  if (!recipientEmail) {
    return new Response(JSON.stringify({ error: "Nao autorizado." }), {
      status: 401,
    });
  }

  try {
    await sendPriceAlertEmail({
      to: recipientEmail,
      name: recipientName,
      listingTitle: "Apartamento de teste",
      listingLocation: "Lisboa, Portugal",
      price: "€ 250.000",
      listingUrl: "http://localhost:3000/imoveis/teste",
      imageUrl: "https://images.unsplash.com/photo-1505691938895-1758d7feb511",
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error:
          error instanceof Error ? error.message : "Falha ao enviar email.",
      }),
      { status: 500 }
    );
  }

  return Response.json({ ok: true });
}
