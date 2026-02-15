// ==============================
// Types
// ==============================

export type GptSignalsV1 = {
  v: 1;
  r: number;
  nr: number;
  m: number;
  b: number;
  k: number;
  ba: number;
  os: number;
  iq: number;
  c: number;
};

export type PoiSummaryV1 = {
  v: 1;
  mt: number;
  sc: number;
  sp: number;
  ph: number;
  gy: number;
  hs: number;
  bs: number;
  cr: number;
  cm: number;
  hw: number;
  pk1: number;
  rs1: number;
  br1: number;
  nt1: number;
};

// ==============================
// Utils
// ==============================

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type DistanceBucket = "muito_perto" | "perto" | "medio" | "longe" | "ausente";
type IntensityBucket = "forte" | "medio" | "fraco" | "ausente";

const isFiniteNumber = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

const isValidPoiDistance = (m?: number) =>
  isFiniteNumber(m) && m > 0 && m < 90000;

const isValidArea = (area?: number | null) =>
  isFiniteNumber(area) && area >= 25 && area <= 1000;

const toDistanceBucket = (value?: number | null): DistanceBucket => {
  if (!isFiniteNumber(value)) return "ausente";
  if (value <= 400) return "muito_perto";
  if (value <= 900) return "perto";
  if (value <= 2000) return "medio";
  return "longe";
};

const toIntensityBucket = (value?: number | null): IntensityBucket => {
  if (!isFiniteNumber(value)) return "ausente";
  if (value <= 1) return "fraco";
  if (value <= 5) return "medio";
  return "forte";
};

const isNear = (bucket: DistanceBucket) =>
  bucket === "muito_perto" || bucket === "perto";

const isPresent = (bucket: DistanceBucket) => bucket !== "ausente";

// ==============================
// Normalization / Validation
// ==============================

export const normalizeSignals = (input: GptSignalsV1): GptSignalsV1 => ({
  v: 1,
  r: clamp01(input.r),
  nr: clamp01(input.nr),
  m: clamp01(input.m),
  b: clamp01(input.b),
  k: clamp01(input.k),
  ba: clamp01(input.ba),
  os: clamp01(input.os),
  iq: clamp01(input.iq),
  c: clamp01(input.c),
});

export const validateSignals = (input: unknown): GptSignalsV1 => {
  if (!input || typeof input !== "object") throw new Error("invalid_gpt_signals");
  const data = input as Record<string, unknown>;
  if (data.v !== 1) throw new Error("invalid_gpt_signals_version");

  const keys = ["r", "nr", "m", "b", "k", "ba", "os", "iq", "c"] as const;
  const values: Record<string, number> = { v: 1 };

  for (const k of keys) {
    const raw = Number(data[k]);
    if (!Number.isFinite(raw)) throw new Error("invalid_gpt_signals_payload");
    values[k] = clamp01(raw);
  }

  return values as GptSignalsV1;
};

export const validatePoiSummary = (input: unknown): PoiSummaryV1 => {
  if (!input || typeof input !== "object") {
    throw new Error("invalid_poi_summary");
  }
  const d = input as Record<string, unknown>;
  if (d.v !== 1) throw new Error("invalid_poi_summary_version");

  const num = (k: string) => Number(d[k]) || 0;

  return {
    v: 1,
    mt: num("mt"),
    sc: num("sc"),
    sp: num("sp"),
    ph: num("ph"),
    gy: num("gy"),
    hs: num("hs"),
    bs: num("bs"),
    cr: num("cr"),
    cm: num("cm"),
    hw: num("hw"),
    pk1: num("pk1"),
    rs1: num("rs1"),
    br1: num("br1"),
    nt1: num("nt1"),
  };
};

export const normalizePoiSummary = (input: PoiSummaryV1): PoiSummaryV1 => ({
  v: 1,
  mt: Math.round(Math.max(0, input.mt)),
  sc: Math.round(Math.max(0, input.sc)),
  sp: Math.round(Math.max(0, input.sp)),
  ph: Math.round(Math.max(0, input.ph)),
  gy: Math.round(Math.max(0, input.gy)),
  hs: Math.round(Math.max(0, input.hs)),
  bs: Math.round(Math.max(0, input.bs)),
  cr: Math.round(Math.max(0, input.cr)),
  cm: Math.round(Math.max(0, input.cm)),
  hw: Math.round(Math.max(0, input.hw)),
  pk1: Math.max(0, Math.round(input.pk1)),
  rs1: Math.max(0, Math.round(input.rs1)),
  br1: Math.max(0, Math.round(input.br1)),
  nt1: Math.max(0, Math.round(input.nt1)),
});

// ==============================
// AI EMBEDDING TEXT (POI-ONLY)
// ==============================

export const buildPoiEmbeddingText = (
  poiSummary: Record<string, number | null | undefined> | null | undefined
) => {
  const poi = poiSummary ?? {};
  const hasAnyPoiValue = Object.values(poi).some((value) => isFiniteNumber(value));
  const hasAny = (keys: string[]) =>
    keys.some((key) => isFiniteNumber((poi as Record<string, unknown>)[key]));
  const hasTransport = hasAny(["mt", "tr", "bs", "tb", "hw"]);
  const hasCommerce = hasAny(["sp", "ph", "cm", "sh", "po", "bn", "cl"]);
  const hasEducation = hasAny(["sc", "cr", "un", "lb"]);
  const hasLeisure = hasAny(["rs1", "cf1", "br1", "nt1", "cn", "th", "ms", "pk", "pk1", "gy", "be", "rv", "cy1"]);
  const hasHealth = hasAny(["hs", "vt"]);

  const distance = {
    metro: toDistanceBucket(poi.mt),
    comboio: toDistanceBucket(poi.tr),
    autocarro: toDistanceBucket(poi.bs),
    terminal: toDistanceBucket(poi.tb),
    highway: toDistanceBucket(poi.hw),
    supermercado: toDistanceBucket(poi.sp),
    farmacia: toDistanceBucket(poi.ph),
    banco: toDistanceBucket(poi.bn),
    correios: toDistanceBucket(poi.po),
    lavandaria: toDistanceBucket(poi.cl),
    comercio: toDistanceBucket(poi.cm),
    shopping: toDistanceBucket(poi.sh),
    escola: toDistanceBucket(poi.sc),
    creche: toDistanceBucket(poi.cr),
    universidade: toDistanceBucket(poi.un),
    biblioteca: toDistanceBucket(poi.lb),
    cinema: toDistanceBucket(poi.cn),
    teatro: toDistanceBucket(poi.th),
    museu: toDistanceBucket(poi.ms),
    ginasio: toDistanceBucket(poi.gy),
    parque: toDistanceBucket(poi.pk),
    praia: toDistanceBucket(poi.be),
    rio: toDistanceBucket(poi.rv),
    saude: toDistanceBucket(poi.hs),
    veterinario: toDistanceBucket(poi.vt),
  };

  const counts = {
    parques: toIntensityBucket(poi.pk1),
    restaurantes: toIntensityBucket(poi.rs1),
    cafes: toIntensityBucket(poi.cf1),
    bares: toIntensityBucket(poi.br1),
    ciclovias: toIntensityBucket(poi.cy1),
  };

  const computeNightlifeStrength = () => {
    const br = poi.br1 ?? 0;
    const nt = poi.nt1 ?? 0;
    if (nt >= 1 || br >= 3) return "forte";
    if (br + nt >= 2) return "moderada";
    return "ausente";
  };

  const vidaNoturna = computeNightlifeStrength();

  const servicosNearCount = [
    distance.farmacia,
    distance.banco,
    distance.correios,
    distance.lavandaria,
    distance.comercio,
  ].filter((bucket) => bucket === "muito_perto" || bucket === "perto").length;
  const servicosAny =
    isNear(distance.farmacia) ||
    isNear(distance.banco) ||
    isNear(distance.correios) ||
    isNear(distance.lavandaria) ||
    isNear(distance.comercio) ||
    distance.farmacia === "medio" ||
    distance.banco === "medio" ||
    distance.correios === "medio" ||
    distance.lavandaria === "medio" ||
    distance.comercio === "medio";
  const servicosEssenciais =
    servicosNearCount >= 2 ? "forte" : servicosAny ? "medio" : "ausente";

  const culturaNearCount = [
    distance.cinema,
    distance.teatro,
    distance.museu,
  ].filter((bucket) => bucket === "muito_perto" || bucket === "perto").length;
  const culturaAny =
    isNear(distance.cinema) ||
    isNear(distance.teatro) ||
    isNear(distance.museu) ||
    distance.cinema === "medio" ||
    distance.teatro === "medio" ||
    distance.museu === "medio";
  const culturaLazer =
    culturaNearCount >= 2 ? "forte" : culturaAny ? "medio" : "ausente";

  const comprasShopping =
    distance.shopping === "muito_perto" || distance.shopping === "perto"
      ? "forte"
      : distance.shopping === "medio"
        ? "medio"
        : "ausente";

  const comercioDia =
    (isNear(distance.comercio) && (isNear(distance.supermercado) || isNear(distance.farmacia)))
      ? "forte"
      : (isNear(distance.supermercado) ||
          isNear(distance.farmacia) ||
          isNear(distance.comercio) ||
          distance.supermercado === "medio" ||
          distance.farmacia === "medio" ||
          distance.comercio === "medio")
        ? "medio"
        : "ausente";

  const vidaApe = comercioDia === "forte" ? "forte" : comercioDia === "medio" ? "medio" : "ausente";

  const transportePublico =
    (isNear(distance.metro) || isNear(distance.autocarro) || isNear(distance.comboio))
      ? "forte"
      : (distance.metro === "medio" || distance.autocarro === "medio" || distance.comboio === "medio")
        ? "medio"
        : "ausente";

  const vidaUrbana =
    (counts.restaurantes === "forte" || counts.cafes === "forte")
      ? "forte"
      : (counts.restaurantes === "medio" || counts.cafes === "medio")
        ? "medio"
        : "ausente";

  const parquesVerde =
    counts.parques === "medio" ||
    counts.parques === "forte" ||
    isNear(distance.parque) ||
    distance.parque === "medio"
      ? "medio"
      : "ausente";

  const familia =
    (isNear(distance.escola) || isNear(distance.creche)) &&
    parquesVerde === "medio" &&
    (counts.parques === "medio" || counts.parques === "forte" || isNear(distance.parque))
      ? "forte"
      : (isNear(distance.escola) || isNear(distance.creche) || distance.escola === "medio" || distance.creche === "medio")
        ? "medio"
        : "ausente";

  const estudante =
    (isNear(distance.universidade) || isNear(distance.biblioteca)) &&
    (transportePublico === "forte" || transportePublico === "medio")
      ? "forte"
      : (distance.universidade === "medio" || distance.biblioteca === "medio")
        ? "medio"
        : "ausente";

  const saudeConveniencia =
    (isNear(distance.farmacia) ||
      isNear(distance.saude) ||
      isNear(distance.veterinario) ||
      distance.farmacia === "medio" ||
      distance.saude === "medio" ||
      distance.veterinario === "medio")
      ? "medio"
      : "ausente";

  const esporteBemEstar =
    (isNear(distance.ginasio) ||
      distance.ginasio === "medio" ||
      counts.ciclovias === "forte" ||
      counts.ciclovias === "medio" ||
      isNear(distance.praia) ||
      isNear(distance.rio) ||
      distance.praia === "medio" ||
      distance.rio === "medio" ||
      counts.parques === "forte" ||
      counts.parques === "medio")
      ? "medio"
      : "ausente";

  const acessoRodoviario =
    distance.highway === "muito_perto" ||
    distance.highway === "perto" ||
    distance.highway === "medio"
      ? "medio"
      : "ausente";

  const pertoDaPraia = isPresent(distance.praia) ? distance.praia : "ausente";

  const vidaNoturnaPresente = vidaNoturna === "forte" || vidaNoturna === "moderada";
  const vibe =
    familia === "forte" && vidaNoturna === "forte"
      ? "mista"
      : vidaNoturnaPresente || vidaUrbana === "forte"
        ? "urbana_animada"
        : familia === "forte" && !vidaNoturnaPresente && vidaUrbana !== "forte"
          ? "residencial_calma"
          : "urbana_equilibrada";

  const sentences: string[] = [];
  if (vidaApe === "forte" || vidaApe === "medio") {
    sentences.push("Comércio do dia a dia por perto, favorecendo rotina a pé.");
  }
  if (transportePublico === "forte" || transportePublico === "medio") {
    sentences.push("Boa mobilidade com acesso a transportes públicos.");
  }
  if (vidaUrbana === "forte" || vidaUrbana === "medio") {
    sentences.push("Região com opções de restaurantes e cafés e ambiente mais ativo.");
  }
  if (parquesVerde === "forte" || parquesVerde === "medio") {
    sentences.push("Áreas verdes e espaços ao ar livre por perto.");
  }
  if (familia === "forte" || familia === "medio") {
    sentences.push("Boa base para rotina de família com serviços educacionais próximos.");
  }
  if (estudante === "forte" || estudante === "medio") {
    sentences.push("Apoio à rotina de estudante com polos de estudo acessíveis.");
  }
  if (saudeConveniencia === "forte" || saudeConveniencia === "medio") {
    sentences.push("Serviços de saúde e conveniência acessíveis na região.");
  }
  if (esporteBemEstar === "forte" || esporteBemEstar === "medio") {
    sentences.push("Opções de bem-estar e atividade física na região.");
  }
  if (servicosEssenciais === "forte" || servicosEssenciais === "medio") {
    sentences.push("Serviços essenciais disponíveis para o dia a dia.");
  }
  if (culturaLazer === "forte" || culturaLazer === "medio") {
    sentences.push("Opções culturais e de lazer urbano na região.");
  }
  if (comprasShopping === "forte" || comprasShopping === "medio") {
    sentences.push("Acesso facilitado a zonas de compras.");
  }

  const bucketPhrase = (bucket: DistanceBucket) => {
    switch (bucket) {
      case "muito_perto":
        return "muito próximo";
      case "perto":
        return "próximo";
      case "medio":
        return "a uma distância moderada";
      case "longe":
        return "mais distante";
      default:
        return "";
    }
  };

  const fallbackSentences: string[] = [];
  if (distance.metro !== "ausente") {
    fallbackSentences.push(`Metro ${bucketPhrase(distance.metro)}, favorecendo deslocações.`);
  }
  if (distance.comboio !== "ausente") {
    fallbackSentences.push(`Comboio ${bucketPhrase(distance.comboio)} para ligações regionais.`);
  }
  if (distance.autocarro !== "ausente") {
    fallbackSentences.push(`Autocarro ${bucketPhrase(distance.autocarro)} para mobilidade diária.`);
  }
  if (distance.supermercado !== "ausente") {
    fallbackSentences.push(`Supermercado ${bucketPhrase(distance.supermercado)} para apoio à rotina.`);
  }
  if (distance.farmacia !== "ausente") {
    fallbackSentences.push(`Farmácia ${bucketPhrase(distance.farmacia)} para conveniência diária.`);
  }
  if (distance.comercio !== "ausente") {
    fallbackSentences.push(`Comércio local ${bucketPhrase(distance.comercio)} na área.`);
  }
  if (distance.parque !== "ausente") {
    fallbackSentences.push(`Parques ${bucketPhrase(distance.parque)} para lazer ao ar livre.`);
  }
  if (distance.praia !== "ausente") {
    fallbackSentences.push(`Praia ${bucketPhrase(distance.praia)} para momentos de descanso.`);
  }
  if (distance.saude !== "ausente") {
    fallbackSentences.push(`Serviços de saúde ${bucketPhrase(distance.saude)} na região.`);
  }
  const movementSentence =
    vidaUrbana === "forte" || vidaNoturna === "forte" || vidaNoturna === "moderada"
      ? "Possível região mais movimentada em horários de pico."
      : null;

  let finalSentences = sentences.slice(0, 4);
  if (finalSentences.length < 2) {
    for (const candidate of fallbackSentences) {
      if (finalSentences.length >= 2) break;
      if (!finalSentences.includes(candidate)) finalSentences.push(candidate);
    }
  }

  if (hasAnyPoiValue && finalSentences.length < 2) {
    if (hasTransport) {
      finalSentences.push("Há indicações de mobilidade pública na zona.");
    }
    if (finalSentences.length < 2 && hasCommerce) {
      finalSentences.push("Há sinais de serviços e comércio de apoio no dia a dia.");
    }
    if (finalSentences.length < 2 && hasEducation) {
      finalSentences.push("Há indícios de apoio educacional na região.");
    }
    if (finalSentences.length < 2 && hasLeisure) {
      finalSentences.push("Há sinais de lazer e vida urbana no entorno.");
    }
    if (finalSentences.length < 2 && hasHealth) {
      finalSentences.push("Há indícios de serviços de saúde e conveniência.");
    }
  }

  if (!hasAnyPoiValue) {
    finalSentences = [];
  }

  if (movementSentence) {
    if (finalSentences.length < 4) {
      finalSentences = [...finalSentences, movementSentence];
    } else if (!finalSentences.includes(movementSentence)) {
      finalSentences = [...finalSentences.slice(0, 3), movementSentence];
    }
  }

  const tradeoffs: string[] = [];
  const pushTradeoff = (tag: string) => {
    if (!tradeoffs.includes(tag)) tradeoffs.push(tag);
  };
  if (vidaUrbana === "forte" || vidaUrbana === "medio" || vidaNoturna === "forte" || vidaNoturna === "moderada") {
    pushTradeoff("contraponto:possivel_movimento");
  }
  if (distance.highway === "muito_perto" || distance.highway === "perto") {
    pushTradeoff("contraponto:possivel_ruido_trafego");
  } else if (distance.highway === "medio") {
    pushTradeoff("contraponto:possivel_trafego_intenso");
  }
  if (
    vibe === "residencial_calma" &&
    vidaUrbana === "ausente" &&
    vidaNoturna === "ausente"
  ) {
    pushTradeoff("contraponto:menos_vida_noturna");
  }

  const br1 = isFiniteNumber(poi.br1) ? poi.br1 : 0;
  const nt1 = isFiniteNumber(poi.nt1) ? poi.nt1 : 0;
  const rs1 = isFiniteNumber(poi.rs1) ? poi.rs1 : 0;
  const cf1 = isFiniteNumber(poi.cf1) ? poi.cf1 : 0;
  const nightlifePoints = br1 + 3 * nt1;
  const noisePoints = br1 + 4 * nt1 + 0.5 * (rs1 + cf1);

  if (nightlifePoints >= 6) pushTradeoff("contraponto:vida_noturna_intensa");
  if (noisePoints >= 8) pushTradeoff("contraponto:ruido_noturno");

  const tourismKeys = ["hostels", "hotels", "attractions", "museums", "monuments"] as const;
  const hasTourism = tourismKeys.some((key) => isFiniteNumber((poi as Record<string, unknown>)[key]));
  if (hasTourism) {
    const hostels = isFiniteNumber(poi.hostels) ? poi.hostels : 0;
    const hotels = isFiniteNumber(poi.hotels) ? poi.hotels : 0;
    const attractions = isFiniteNumber(poi.attractions) ? poi.attractions : 0;
    const museums = isFiniteNumber(poi.museums) ? poi.museums : 0;
    const monuments = isFiniteNumber(poi.monuments) ? poi.monuments : 0;
    const tourismPoints = 2 * hostels + hotels + 2 * attractions + 2 * museums + 2 * monuments;
    if (tourismPoints >= 6) pushTradeoff("contraponto:turismo_forte");
  }

  const tags: string[] = [];
  tags.push(`vibe:${vibe}`);
  if (vidaApe === "forte" || vidaApe === "medio") {
    tags.push(`intenção:vida_a_pe_${vidaApe}`);
  }
  if (transportePublico === "forte" || transportePublico === "medio") {
    tags.push(`intenção:transporte_publico_${transportePublico}`);
  }
  if (
    distance.metro === "muito_perto" ||
    distance.metro === "perto" ||
    distance.metro === "medio"
  ) {
    tags.push(`intenção:perto_do_metro_${distance.metro}`);
  }
  if (distance.comboio !== "ausente") {
    tags.push(`intenção:perto_do_comboio_${distance.comboio}`);
  }
  if (comercioDia === "forte" || comercioDia === "medio") {
    tags.push(`intenção:comercio_dia_a_dia_${comercioDia}`);
  }
  if (vidaUrbana === "forte" || vidaUrbana === "medio") {
    tags.push(`intenção:restaurantes_cafes_${vidaUrbana}`);
  }
  if (vidaNoturna === "forte" || vidaNoturna === "moderada") {
    tags.push(`intenção:vida_noturna_${vidaNoturna}`);
  }
  if (parquesVerde === "forte" || parquesVerde === "medio") {
    tags.push(`intenção:parques_verde_${parquesVerde}`);
  }
  if (familia === "forte" || familia === "medio") {
    tags.push(`intenção:escolas_familia_${familia}`);
  }
  if (estudante === "forte" || estudante === "medio") {
    tags.push(`intenção:universidade_estudante_${estudante}`);
  }
  if (saudeConveniencia === "forte" || saudeConveniencia === "medio") {
    tags.push(`intenção:saude_conveniencia_${saudeConveniencia}`);
  }
  if (esporteBemEstar === "forte" || esporteBemEstar === "medio") {
    tags.push(`intenção:esporte_bem_estar_${esporteBemEstar}`);
  }
  if (servicosEssenciais === "forte" || servicosEssenciais === "medio") {
    tags.push(`intenção:servicos_essenciais_${servicosEssenciais}`);
  }
  if (culturaLazer === "forte" || culturaLazer === "medio") {
    tags.push(`intenção:cultura_lazer_${culturaLazer}`);
  }
  if (comprasShopping === "forte" || comprasShopping === "medio") {
    tags.push(`intenção:compras_shopping_${comprasShopping}`);
  }
  if (acessoRodoviario === "forte" || acessoRodoviario === "medio") {
    tags.push(`intenção:acesso_rodoviario_${acessoRodoviario}`);
  }
  if (pertoDaPraia !== "ausente") {
    tags.push(`intenção:perto_da_praia_${pertoDaPraia}`);
  }

  if (vidaUrbana === "forte" || vidaUrbana === "medio") {
    tags.push(
      `bom_para:solteiro_${vidaUrbana}`,
      `bom_para:casal_${vidaUrbana}`,
      `estilo:foodie_${vidaUrbana}`
    );
  }
  if (familia === "forte" || familia === "medio") {
    tags.push(`bom_para:familia_${familia}`);
  }
  if (estudante === "forte" || estudante === "medio") {
    tags.push(`bom_para:estudante_${estudante}`);
  }
  if (vidaApe === "forte" || vidaApe === "medio") {
    tags.push(`estilo:rotina_pratica_${vidaApe}`);
  }
  if (esporteBemEstar === "forte" || esporteBemEstar === "medio") {
    tags.push(`estilo:fitness_${esporteBemEstar}`);
  }

  const synonyms: string[] = [];
  if (vidaApe === "forte") {
    synonyms.push("sinonimo:da_pra_fazer_tudo_a_pe");
    synonyms.push("sinonimo:perto_de_tudo", "sinonimo:comercio_a_porta", "sinonimo:bem_localizado");
  } else if (vidaApe === "medio") {
    synonyms.push("sinonimo:rotina_pratica", "sinonimo:servicos_por_perto");
  }
  if (transportePublico === "forte" || transportePublico === "medio") {
    synonyms.push("sinonimo:perto_de_transportes");
  }
  if (distance.metro === "muito_perto" || distance.metro === "perto" || distance.metro === "medio") {
    synonyms.push("sinonimo:perto_do_metro");
  }
  if (
    distance.supermercado === "muito_perto" ||
    distance.supermercado === "perto" ||
    distance.supermercado === "medio"
  ) {
    synonyms.push("sinonimo:perto_de_mercado");
  }
  if (
    distance.escola === "muito_perto" ||
    distance.escola === "perto" ||
    distance.escola === "medio" ||
    distance.creche === "muito_perto" ||
    distance.creche === "perto" ||
    distance.creche === "medio"
  ) {
    synonyms.push("sinonimo:perto_de_escolas");
  }
  if (vibe === "urbana_animada") {
    synonyms.push("sinonimo:zona_animada");
  } else if (vibe === "residencial_calma") {
    synonyms.push("sinonimo:zona_calma", "sinonimo:bairro_tranquilo");
  }
  if (culturaLazer === "forte" || culturaLazer === "medio") {
    synonyms.push("sinonimo:vida_cultural");
  }
  if (comprasShopping === "forte" || comprasShopping === "medio") {
    synonyms.push("sinonimo:zona_comercial");
  }

  const text = [
    finalSentences.join(" "),
    "",
    tags.join("\n"),
    synonyms.length ? `\n${synonyms.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const missingFields = Object.entries({
    mt: poi.mt,
    tr: poi.tr,
    bs: poi.bs,
    tb: poi.tb,
    hw: poi.hw,
    cy1: poi.cy1,
    sp: poi.sp,
    ph: poi.ph,
    cm: poi.cm,
    sh: poi.sh,
    po: poi.po,
    bn: poi.bn,
    cl: poi.cl,
    sc: poi.sc,
    cr: poi.cr,
    un: poi.un,
    lb: poi.lb,
    rs1: poi.rs1,
    cf1: poi.cf1,
    br1: poi.br1,
    nt1: poi.nt1,
    cn: poi.cn,
    th: poi.th,
    ms: poi.ms,
    pk: poi.pk,
    pk1: poi.pk1,
    gy: poi.gy,
    be: poi.be,
    rv: poi.rv,
    hs: poi.hs,
    vt: poi.vt,
  })
    .filter(([, value]) => value === null || value === undefined)
    .map(([key]) => key);

  const notes: string[] = [];
  if (missingFields.length) {
    notes.push("campos de POI ausentes no resumo");
  }

  return {
    aiEmbeddingText: text.trim(),
    aiEmbeddingMissing: {
      missingFields,
      notes,
      tradeoffs,
    },
  };
};

// ==============================
// Labels (image + POI, high-signal)
// ==============================

export const buildEnrichmentLabels = (
  signals: GptSignalsV1,
  poi: PoiSummaryV1
) => {
  const labels: string[] = [];
  const confident = signals.c >= 0.5;
  const include = (s: number, t: number) => (confident ? s >= t : s >= 0.85);

  if (include(signals.r, 0.75)) labels.push("renovated");
  if (include(signals.nr, 0.7)) labels.push("needs renovation");
  if (include(signals.b, 0.7)) labels.push("bright");
  if (include(signals.m, 0.65)) labels.push("modern");
  if (include(signals.k, 0.8)) labels.push("fitted kitchen");
  if (include(signals.ba, 0.6)) labels.push("balcony");
  if (include(signals.os, 0.6)) labels.push("open space");

  if (isValidPoiDistance(poi.mt) && poi.mt < 700) labels.push("near metro");
  if (isValidPoiDistance(poi.sc) && poi.sc < 900) labels.push("near schools");
  if (isValidPoiDistance(poi.sp) && poi.sp < 600) labels.push("near supermarket");
  if (poi.pk1 >= 1) labels.push("near parks");
  if (poi.rs1 >= 15) labels.push("many restaurants nearby");

  return labels;
};

// ==============================
// AI EMBEDDING TEXT (SEMANTIC)
// ==============================

export const buildAiEmbeddingText = (input: {
  propertyType?: string | null;
  offerType?: string | null;
  rooms?: number | null;
  area?: number | null;
  location: string;
  features: string[];
  tags: string[];
  labels: string[];
  poi: PoiSummaryV1;
  isPetFriendly?: boolean | null; // ✅ NEW
}) => {
  const lines: string[] = [];

  const featurePool = [...(input.features ?? []), ...(input.tags ?? [])].map((f) =>
    String(f).toLowerCase()
  );

  // --- Core identity
  if (input.propertyType) {
    lines.push(`listing_type: ${input.propertyType.toLowerCase()}`);
  }
  if (isFiniteNumber(input.rooms)) {
    lines.push(`typology: T${input.rooms}`);
  }
  if (input.location) {
    lines.push(`location: ${input.location.toLowerCase()}`);
  }

  // --- Neighborhood profile
  const neighborhood: string[] = [];
  if (input.poi.sc < 900 || input.poi.sp < 700) {
    neighborhood.push("serviços do dia a dia próximos");
  }
  if (input.poi.rs1 >= 10) {
    neighborhood.push("zona urbana ativa");
  }
  if (input.poi.pk1 >= 1) {
    neighborhood.push("presença de áreas verdes");
  }
  if (neighborhood.length) {
    lines.push(`neighborhood_profile: ${neighborhood.join(", ")}`);
  }

  // --- Audience intents
  const audience: string[] = [];

  if (input.rooms === 0 || input.rooms === 1) {
    audience.push("solteiro", "estudante");
  }
  if (input.rooms === 2) {
    audience.push("casal", "home office parcial");
  }
  if (input.rooms && input.rooms >= 3) {
    audience.push("família", "home office completo");
  }
  if (input.poi.pk1 >= 1 || input.poi.sc < 800) {
    audience.push("família com crianças");
  }

  // ✅ Pet-friendly must come from explicit boolean
  if (input.isPetFriendly === true) {
    audience.push("aceita animais", "pet-friendly");
  }

  if (audience.length) {
    lines.push(`audience_intents: ${[...new Set(audience)].join(", ")}`);
  }

  // --- Lifestyle
  const lifestyle: string[] = [];
  if (input.labels.includes("bright")) lifestyle.push("boa luz natural");
  if (input.labels.includes("modern")) lifestyle.push("estilo moderno");
  if (input.poi.rs1 >= 15) lifestyle.push("vida urbana ativa");
  if (input.poi.rs1 <= 3 && input.poi.pk1 >= 1) lifestyle.push("ambiente calmo");
  if (lifestyle.length) {
    lines.push(`lifestyle: ${lifestyle.join(", ")}`);
  }

  // --- Mobility
  const mobility: string[] = [];
  if (input.poi.mt < 700) mobility.push("metro próximo");
  if (input.poi.ph < 700) mobility.push("farmacia próximo");
  if (input.poi.gy < 700) mobility.push("ginasio próximo");
  if (input.poi.hs < 700) mobility.push("hospital próximo");
  if (input.poi.cr < 700) mobility.push("creche próximo");
  if (input.poi.bs < 600) mobility.push("autocarro próximo");
  if (input.poi.hw < 1000) mobility.push("acesso fácil a vias rápidas");
  if (mobility.length) {
    lines.push(`mobility: ${mobility.join(", ")}`);
  }

  // --- Amenities
  const amenitiesHome = ["varanda", "open space", "cozinha equipada", "mobilado"].filter(
    (a) => featurePool.some((f) => f.includes(a))
  );
  if (amenitiesHome.length) {
    lines.push(`amenities_home: ${amenitiesHome.join(", ")}`);
  }

  const amenitiesBuilding = ["elevador", "garagem", "estacionamento"].filter(
    (a) => featurePool.some((f) => f.includes(a))
  );
  if (amenitiesBuilding.length) {
    lines.push(`amenities_building: ${amenitiesBuilding.join(", ")}`);
  }

  // --- Condition (image-based)
  if (input.labels.includes("needs renovation")) {
    lines.push("condition: precisa de obras");
  } else if (input.labels.includes("renovated")) {
    lines.push("condition: aparenta estar remodelado");
  }

  return lines.join("\n");
};

// ==============================
// MERGE
// ==============================

export const mergeEnrichment = (
  listing: {
    propertyType?: string | null;
    offerType?: string | null;
    rooms?: number | null;
    area?: number | null;
    location: string;
    features: string[];
    tags: string[];
    isPetFriendly?: boolean | null; // ✅ NEW
  },
  signals: GptSignalsV1,
  poi: PoiSummaryV1
) => {
  const labels = buildEnrichmentLabels(signals, poi);

  const aiEmbeddingText = buildAiEmbeddingText({
    ...listing,
    labels,
    poi,
    isPetFriendly: listing.isPetFriendly ?? null,
  });

  return {
    labels,
    aiEmbeddingText,
  };
};
