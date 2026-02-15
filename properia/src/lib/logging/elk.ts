import { ELK_LOG_STDOUT as ELK_LOG_STDOUT_RAW } from "@/lib/config";

const ELK_LOG_STDOUT = ELK_LOG_STDOUT_RAW !== "false";

export type ElkEvent = {
  event: string;
  timestamp?: string;
  [key: string]: unknown;
};

export const logEvent = (payload: ElkEvent) => {
  if (!ELK_LOG_STDOUT) return;
  const enriched = {
    timestamp: new Date().toISOString(),
    ...payload,
  };
  console.log(JSON.stringify(enriched));
};
