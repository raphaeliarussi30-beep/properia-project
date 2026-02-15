// promptIntent.ts

export type Intent = { key: string; label: string };

export type PromptIntent = {
  rawPrompt: string;
  normalizedPrompt: string;
  intentions: Intent[];
  softPreferences: Intent[];
  unmappedTerms: string[]; // ✅ termos pedidos no prompt que não caíram em nenhum intent mapeado
};

const INTENT_LABELS: Record<string, string> = {
  perto_do_metro: "Perto do metro",
  perto_de_transportes: "Perto de transportes",
  vida_a_pe: "Vida a pe",
  zona_calma: "Zona calma",
  zona_animada: "Zona animada",
  restaurantes_cafes: "Restaurantes e cafes",
  vida_noturna: "Vida noturna",
  parques_verde: "Parques e verde",
  escolas_familia: "Escolas e familia",
  universidade_estudante: "Universidade e estudante",
  saude_conveniencia: "Saude e conveniencia",
  compras_shopping: "Compras e shopping",
  cultura_lazer: "Cultura e lazer",
  ruido_trafego: "Ruido e trafego",
  silencio: "Silencio",
};

export const normalizePt = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const includesAny = (text: string, terms: string[]) =>
  terms.some((term) => text.includes(term));

const hasNegation = (text: string, terms: string[]) => {
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`\\bsem\\s+${escaped}\\b`);
    return pattern.test(text);
  });
};

/**
 * Stopwords e termos “genéricos” que não devem virar unmapped.
 * (PT-PT + PT-BR)
 */
const STOPWORDS = new Set<string>([
  "eu",
  "quero",
  "queria",
  "gostaria",
  "preciso",
  "busco",
  "procuro",
  "um",
  "uma",
  "uns",
  "umas",
  "no",
  "na",
  "nos",
  "nas",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "para",
  "pra",
  "pro",
  "com",
  "sem",
  "perto",
  "proximo",
  "próximo",
  "ao",
  "aos",
  "a",
  "as",
  "o",
  "os",
  "em",
  "e",
  "ou",
  "que",
  "meu",
  "minha",
  "meus",
  "minhas",
  "porto",
  "lisboa",
  "braga",
  "gaia",
  "matosinhos",
  "apartamento",
  "casa",
  "t0",
  "t1",
  "t2",
  "t3",
  "t4",
  "t5",
  "tambem",
  "também",
  "tambem com",
  "também com",
  "televisao",
  "televisão",
  "tv",
  "tvs",
  "com televisao",
  "com televisão",
]);

/**
 * Vocabulário “conhecido” que já é coberto por intents mapeados.
 * Se um termo cair aqui, não deve ser marcado como unmapped.
 */
const KNOWN_TERMS = [
  // metro / transportes
  "metro",
  "metrô",
  "metre",
  "metropolitano",
  "estacao",
  "estação",
  "comboio",
  "trem",
  "autocarro",
  "ônibus",
  "onibus",
  "transportes",
  "subway",
  "train",
  "bus",

  // vida a pé
  "a pe",
  "à pe",
  "caminhar",
  "walkable",

  // calma / animada
  "calmo",
  "calma",
  "tranquilo",
  "tranquila",
  "sossegado",
  "silencioso",
  "silencio",
  "silêncio",
  "animado",
  "animada",
  "movimento",
  "vida urbana",

  // food / noite
  "restaurante",
  "restaurantes",
  "cafe",
  "cafes",
  "café",
  "bar",
  "bares",
  "balada",
  "noite",
  "noturno",
  "vida noturna",

  // verde
  "parque",
  "parques",
  "jardim",
  "verde",
  "natureza",

  // família / educação
  "escola",
  "escolas",
  "colegio",
  "colégio",
  "creche",
  "infantil",
  "universidade",
  "faculdade",
  "estudante",

  // saúde
  "farmacia",
  "farmácia",
  "hospital",
  "hospitais",
  "clinica",
  "clínica",
  "clinicas",
  "clínicas",
  "saude",
  "saúde",

  // compras / cultura
  "shopping",
  "centro comercial",
  "centro comercial",
  "mall",
  "cinema",
  "teatro",
  "museu",

  // tráfego / rodovia
  "transito",
  "trânsito",
  "rodovia",
  "autoestrada",
  "avenida",
].map(normalizePt);

const isKnownOrStopword = (termRaw: string) => {
  const t = normalizePt(termRaw);
  if (!t) return true;
  if (STOPWORDS.has(t)) return true;

  // se o termo contém números curtos tipo "t2" etc, ignora
  if (/^t\d+$/i.test(t)) return true;

  // se cair em conhecido (direto ou por contenção), ignora
  return KNOWN_TERMS.some((k) => t === k || t.includes(k) || k.includes(t));
};

const sanitizeUnmappedCandidate = (termRaw: string): string | null => {
  const t = normalizePt(termRaw);
  if (!t) return null;
  if (STOPWORDS.has(t)) return null;
  if (/\d/.test(t)) return null;
  if (/^t\d+$/i.test(t)) return null;

  const tokens = t
    .split(" ")
    .map((token) => token.trim())
    .filter(Boolean)
    .filter((token) => !STOPWORDS.has(token))
    .filter((token) => !/^\d+$/.test(token))
    .filter((token) => !/^t\d+$/i.test(token))
    .filter((token) => !KNOWN_TERMS.includes(token));

  if (!tokens.length) return null;

  const cleaned = tokens.join(" ").trim();
  if (!cleaned || cleaned.length < 3) return null;
  if (STOPWORDS.has(cleaned)) return null;
  if (KNOWN_TERMS.includes(cleaned)) return null;

  return cleaned;
};

/**
 * Extrai termos “não mapeados” do prompt.
 * Heurística: pega o que vem depois de “com”, “tem”, “que tenha”, “e”.
 * Ex.: "perto do metro com playstation e lareira" -> ["playstation","lareira"]
 */
const extractUnmappedTerms = (rawPrompt: string): string[] => {
  const t = normalizePt(rawPrompt);

  const chunks: string[] = [];

  // com ...
  [...t.matchAll(/\bcom\s+([a-z0-9\s]{2,80})/g)].forEach((m) => chunks.push(m[1] ?? ""));
  // tem ...
  [...t.matchAll(/\btem\s+([a-z0-9\s]{2,80})/g)].forEach((m) => chunks.push(m[1] ?? ""));
  // que tenha ...
  [...t.matchAll(/\bque\s+tenha\s+([a-z0-9\s]{2,80})/g)].forEach((m) => chunks.push(m[1] ?? ""));

  if (!chunks.length) return [];

  // quebra em tokens simples + também tenta capturar bigramas úteis (“ar condicionado”)
  const tokens = chunks
    .join(" ")
    .split(/\b(e|tambem|também)\b/g)
    .join(" ")
    .split(" ")
    .map((s) => s.trim())
    .filter(Boolean);

  const candidates: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const a = tokens[i];
    const b = tokens[i + 1];

    if (!a) continue;

    // pega bigrama se fizer sentido (ex.: "ar condicionado", "porta blindada")
    if (b && a.length >= 2 && b.length >= 2) {
      if (isKnownOrStopword(a) || isKnownOrStopword(b)) continue;
      const bigram = `${a} ${b}`;
      if (!isKnownOrStopword(bigram)) candidates.push(bigram);
    }

    // token sozinho
    if (!isKnownOrStopword(a)) candidates.push(a);
  }

  // limpa duplicados, remove coisas muito curtas/lixo, limita
  const unique = Array.from(
    new Set(
      candidates
        .map((s) => sanitizeUnmappedCandidate(s))
        .filter((s): s is string => Boolean(s))
    )
  ).slice(0, 5);

  return unique;
};

export const extractPromptIntentions = (promptPt: string): PromptIntent => {
  const normalizedPrompt = normalizePt(promptPt);
  const intentions: Intent[] = [];

  const add = (key: string) => {
    if (intentions.some((item) => item.key === key)) return;
    intentions.push({ key, label: INTENT_LABELS[key] ?? key });
  };

  // ✅ PT-PT + PT-BR + variações comuns
  if (includesAny(normalizedPrompt, ["metro", "metre", "metrô", "metropolitano"])) {
    add("perto_do_metro");
  }

  if (
    includesAny(normalizedPrompt, [
      "transportes",
      "transporte publico",
      "transporte público",
      "autocarro",
      "onibus",
      "ônibus",
      "comboio",
      "trem",
      "estacao",
      "estação",
    ])
  ) {
    add("perto_de_transportes");
  }

  if (includesAny(normalizedPrompt, ["a pe", "à pe", "caminhar", "walkable"])) {
    add("vida_a_pe");
  }

  if (includesAny(normalizedPrompt, ["calmo", "calma", "tranquilo", "tranquila", "sossegado"])) {
    add("zona_calma");
  }

  if (includesAny(normalizedPrompt, ["animado", "animada", "movimento", "vida urbana"])) {
    add("zona_animada");
  }

  if (includesAny(normalizedPrompt, ["restaurante", "restaurantes", "cafe", "cafes", "café"])) {
    add("restaurantes_cafes");
  }

  const nightlifeTerms = ["bar", "bares", "balada", "noite", "noturno", "vida noturna"];
  const nightlifeNegated = hasNegation(normalizedPrompt, nightlifeTerms);
  if (!nightlifeNegated && includesAny(normalizedPrompt, nightlifeTerms)) {
    add("vida_noturna");
  }

  if (includesAny(normalizedPrompt, ["parque", "parques", "verde", "jardim", "natureza"])) {
    add("parques_verde");
  }

  if (includesAny(normalizedPrompt, ["escola", "escolas", "colegio", "colégio", "creche"])) {
    add("escolas_familia");
  }

  if (includesAny(normalizedPrompt, ["universidade", "faculdade", "estudante"])) {
    add("universidade_estudante");
  }

  if (
    includesAny(normalizedPrompt, [
      "farmacia",
      "farmácia",
      "hospital",
      "hospitais",
      "clinica",
      "clínica",
      "clinicas",
      "clínicas",
      "saude",
      "saúde",
    ])
  ) {
    add("saude_conveniencia");
  }

  if (includesAny(normalizedPrompt, ["shopping", "centro comercial", "mall"])) {
    add("compras_shopping");
  }

  if (includesAny(normalizedPrompt, ["cinema", "teatro", "museu"])) {
    add("cultura_lazer");
  }

  if (includesAny(normalizedPrompt, ["transito", "trânsito", "rodovia", "autoestrada", "avenida"])) {
    add("ruido_trafego");
  }

  if (includesAny(normalizedPrompt, ["silencioso", "silencio", "silêncio"])) {
    add("silencio");
    add("zona_calma");
  }

  // ✅ termos não mapeados (ex.: “playstation”)
  const unmappedTerms = extractUnmappedTerms(promptPt);

  return {
    rawPrompt: promptPt,
    normalizedPrompt,
    intentions,
    softPreferences: intentions.slice(),
    unmappedTerms,
  };
};
