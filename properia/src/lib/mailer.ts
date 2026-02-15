import nodemailer from "nodemailer";

const smtpHost = process.env.SMTP_HOST;
const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 0;
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;
const smtpSecure = process.env.SMTP_SECURE === "true";
const fromEmail = process.env.SMTP_FROM_EMAIL;
const fromName = process.env.SMTP_FROM_NAME ?? "ProperIA";

const isMailConfigured =
  smtpHost && smtpPort && smtpUser && smtpPass && fromEmail;

const transporter =
  isMailConfigured
    ? nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })
    : null;

type PriceAlertEmailPayload = {
  to: string;
  name?: string | null;
  listingTitle: string;
  listingLocation: string;
  price: string;
  listingUrl: string;
  imageUrl?: string | null;
};

export async function sendPriceAlertEmail(payload: PriceAlertEmailPayload) {
  if (!transporter || !fromEmail) {
    throw new Error("SMTP not configured");
  }

  const subject = `Preço atingido: ${payload.listingTitle}`;
  const preview = `O imóvel atingiu o preço definido (${payload.price}).`;
  const imageBlock = payload.imageUrl
    ? `<img src="${payload.imageUrl}" alt="${payload.listingTitle}" style="width:100%;height:auto;border-radius:18px;display:block;" />`
    : "";
  const html = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#f7f7fb; padding:32px;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:24px;box-shadow:0 12px 40px rgba(15,23,42,0.12);overflow:hidden;">
      <div style="padding:28px 28px 0;">
        <p style="font-size:12px;letter-spacing:0.28em;text-transform:uppercase;color:#94a3b8;margin:0 0 10px;">
          Alerta de preço
        </p>
        <h1 style="font-size:22px;margin:0;color:#0f172a;">${payload.listingTitle}</h1>
        <p style="margin:8px 0 0;color:#64748b;font-size:14px;">${payload.listingLocation}</p>
      </div>
      <div style="padding:20px 28px 0;">
        ${imageBlock}
      </div>
      <div style="padding:24px 28px;">
        <div style="background:#eef2ff;border-radius:16px;padding:16px 18px;margin-bottom:18px;">
          <p style="margin:0;color:#1e293b;font-size:14px;">Preço atual</p>
          <p style="margin:6px 0 0;font-size:24px;font-weight:700;color:#1d4ed8;">${payload.price}</p>
        </div>
        <p style="margin:0 0 18px;color:#475569;font-size:14px;">
          ${payload.name ? `Olá ${payload.name},` : "Olá,"} o imóvel atingiu o preço que você configurou. Aproveite para ver os detalhes completos.
        </p>
        <a href="${payload.listingUrl}" style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600;font-size:14px;">
          Ver anúncio
        </a>
        <p style="margin:18px 0 0;color:#94a3b8;font-size:12px;">${preview}</p>
      </div>
      <div style="background:#f8fafc;padding:16px 28px;color:#94a3b8;font-size:11px;">
        Se não deseja receber mais alertas, ajuste suas preferências no anúncio.
      </div>
    </div>
  </div>`;

  try {
    const info = await transporter.sendMail({
      from: `${fromName} <${fromEmail}>`,
      to: payload.to,
      subject,
      html,
    });
    console.info("[mailer] sent", {
      messageId: info.messageId,
      to: payload.to,
    });
  } catch (error) {
    console.error("[mailer] send failed", {
      to: payload.to,
      error,
    });
    throw error;
  }
}
