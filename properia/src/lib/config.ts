export const POSTGRES_URL =
  process.env.POSTGRES_URL ?? "postgresql://localhost:5432/properia";

export const REDIS_URL =
  process.env.REDIS_URL ?? "redis://localhost:6379";

export const ELK_LOG_STDOUT = process.env.ELK_LOG_STDOUT ?? "true";
