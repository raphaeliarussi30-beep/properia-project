export const PROPERTY_TYPE_MAP: Record<string, string> = {
  estudio: "estudio",
  studio: "estudio",
  t0: "estudio",
  apartamento: "apartamento",
  apto: "apartamento",
  apartment: "apartamento",
  moradia: "moradia",
  casa: "moradia",
  vivenda: "moradia",
  villa: "moradia",
  house: "moradia",
  home: "moradia",
  condominium: "apartamento",
  condo: "apartamento",
  loft: "loft",
  duplex: "duplex",
  penthouse: "penthouse",
};

export const KEYWORD_ALIASES = [
  { key: "garagem", aliases: ["garagem", "estacionamento", "box", "garage", "parking"] },
  { key: "piscina", aliases: ["piscina", "piscinas"] },
  { key: "aquecimento", aliases: ["aquecimento", "aquecida", "caldeira"] },
  { key: "ar condicionado", aliases: ["ar condicionado", "ar-condicionado", "air conditioning", "ac"] },
  { key: "varanda", aliases: ["varanda", "terraço", "terraco", "sacada", "balcony", "terrace"] },
  { key: "elevador", aliases: ["elevador", "ascensor"] },
  { key: "mobilado", aliases: ["mobilado", "mobiliado", "furnished"] },
  { key: "jardim", aliases: ["jardim", "quintal", "garden", "yard"] },

  // (mantém o resto que você já tem aqui)
] as const;

export const OFFER_TYPE_ALIASES = [
  {
    value: "Arrendamento",
    aliases: [
      "arrendamento",
      "arrendar",
      "para arrendar",
      "alugar",
      "aluguel",
      "rent",
      "rental",
      "for rent",
    ],
  },
  {
    value: "Venda",
    aliases: [
      "venda",
      "vender",
      "para vender",
      "comprar",
      "compra",
      "buy",
      "sale",
      "for sale",
    ],
  },
] as const;

export const SYNONYM_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bapto\b/g, "apartamento"],
  [/\bapt\b/g, "apartamento"],
  [/\balugar\b/g, "arrendamento"],
  [/\baluguel\b/g, "arrendamento"],
  [/\barrendar\b/g, "arrendamento"],
  [/\bcomprar\b/g, "venda"],
  [/\bcompra\b/g, "venda"],
];
