import { prisma } from "@/lib/prisma";
import type { SearchIntent } from "@/services/search/types";

export const logDomainClassification = async (params: {
  queryText: string;
  domain: string;
  language?: string;
  score?: number;
}) => {
  if (process.env.MOCK_MODE === "true") return;
  try {
    await prisma.domainClassificationLog.create({
      data: {
        queryText: params.queryText,
        domain: params.domain,
        language: params.language ?? null,
        score: params.score ?? null,
      },
    });
  } catch {
    // ignore logging failures
  }
};

export const logSearch = async (params: {
  queryText: string;
  normalizedQuery?: string;
  domain?: string;
  language?: string;
  intent?: SearchIntent | null;
  hardFilters?: Record<string, unknown> | null;
  ranking?: Record<string, unknown> | null;
}) => {
  if (process.env.MOCK_MODE === "true") return;
  try {
    await prisma.searchLog.create({
      data: {
        queryText: params.queryText,
        normalizedQuery: params.normalizedQuery ?? null,
        domain: params.domain ?? null,
        language: params.language ?? null,
        hardFilters: params.hardFilters ?? undefined,
        intentJson: params.intent ?? undefined,
        rankingJson: params.ranking ?? undefined,
      },
    });
  } catch {
    // ignore logging failures
  }
};
