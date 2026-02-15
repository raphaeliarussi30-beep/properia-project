import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";

const AWS_REGION = process.env.AWS_REGION ?? "eu-west-1";
const AWS_S3_BUCKET = process.env.AWS_S3_BUCKET ?? "";
const CLOUDFRONT_URL = process.env.CLOUDFRONT_URL ?? "";

const s3 = new S3Client({
  region: AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
  },
});

const sanitizeExt = (value: string) =>
  value.replace(/[^a-z0-9.]/gi, "").toLowerCase();

export const buildListingImageKey = (listingId: string, name: string) => {
  const ext = sanitizeExt(name.split(".").pop() ?? "jpg");
  const safeExt = ext || "jpg";
  const id = crypto.randomUUID();
  const date = new Date().toISOString().slice(0, 10);
  return `listings/${listingId}/${date}/${id}.${safeExt}`;
};

export const buildCdnUrl = (key: string) => {
  const base = CLOUDFRONT_URL.replace(/\/$/, "");
  return `${base}/${key}`;
};

export const createPresignedUpload = async (params: {
  key: string;
  contentType: string;
}) => {
  if (!AWS_S3_BUCKET) {
    throw new Error("AWS_S3_BUCKET_not_configured");
  }
  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error("AWS_credentials_not_configured");
  }

  const command = new PutObjectCommand({
    Bucket: AWS_S3_BUCKET,
    Key: params.key,
    ContentType: params.contentType,
    CacheControl: "public, max-age=31536000, immutable",
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
  return {
    uploadUrl,
    cdnUrl: buildCdnUrl(params.key),
    key: params.key,
  };
};
