export type SpringRule = {
  featureKey?: string;
  operator?: string;
  value?: number;
  weight?: number;
};

export type ParserIntentContractInput = {
  lifestyleIntents?: Record<string, number>;
  propertyIntents?: Record<string, number>;
  must?: SpringRule[];
  should?: SpringRule[];
  avoid?: SpringRule[];
  requiredPropertyFeatures?: string[];
  preferredPropertyFeatures?: string[];
  avoidedPropertyFeatures?: string[];
};

export type IntentForCardV1 = {
  intentVersion: "v1";
  lifestyleIntents: Record<string, number>;
  propertyIntents: Record<string, number>;
  must: SpringRule[];
  should: SpringRule[];
  avoid: SpringRule[];
  requiredPropertyFeatures: string[];
  preferredPropertyFeatures: string[];
  avoidedPropertyFeatures: string[];
};

export const buildIntentForCardV1 = (
  parsedIntent?: ParserIntentContractInput
): IntentForCardV1 => ({
  intentVersion: "v1",
  lifestyleIntents: parsedIntent?.lifestyleIntents ?? {},
  propertyIntents: parsedIntent?.propertyIntents ?? {},
  must: parsedIntent?.must ?? [],
  should: parsedIntent?.should ?? [],
  avoid: parsedIntent?.avoid ?? [],
  requiredPropertyFeatures: parsedIntent?.requiredPropertyFeatures ?? [],
  preferredPropertyFeatures: parsedIntent?.preferredPropertyFeatures ?? [],
  avoidedPropertyFeatures: parsedIntent?.avoidedPropertyFeatures ?? [],
});
