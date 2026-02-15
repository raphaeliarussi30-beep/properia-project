#!/usr/bin/env python3
import argparse
import base64
import json
import re
from io import BytesIO
from typing import Optional

import requests
from PIL import Image


def load_image_from_url(url: str) -> Image.Image:
    response = requests.get(url, timeout=20)
    response.raise_for_status()
    return Image.open(BytesIO(response.content)).convert("RGB")


def load_image_from_file(path: str) -> Image.Image:
    return Image.open(path).convert("RGB")


ALLOWED_FEATURES = [
    # Luz
    "Muita luz natural",
    "Iluminação natural moderada",
    "Iluminação artificial embutida",
    "Iluminação artificial decorativa",

    # Estilo / decoração (visualmente inferível)
    "Estilo moderno",
    "Estilo clássico",
    "Decoração minimalista",
    "Decoração contemporânea",

    # Layout
    "Open space",
    "Ambiente integrado",
    "Ambiente compacto",
    "Ambiente amplo",

    # Cozinha (apenas quando visível)
    "Cozinha moderna",
    "Cozinha equipada",
    "Cozinha americana",
    "Armários planejados",

    # Pisos
    "Piso em madeira",
    "Piso cerâmico",
    "Piso laminado",
    "Piso em porcelanato",

    # Aberturas / exteriores visíveis
    "Janela ampla",
    "Porta de vidro",
    "Varanda",
    "Terraço",
    "Jardim",
    "Logradouro",

    # Vista (somente se claramente visível)
    "Vista cidade",
    "Vista mar",
    "Vista para zonas verdes",

    # Estado visual (com cuidado)
    "Bem conservado",
    "Acabamentos modernos",
    "Acabamentos neutros",

    # Conforto visual
    "Ambiente acolhedor",
    "Ambiente bem decorado",
]


def build_system_prompt() -> str:
    allowed = ", ".join(ALLOWED_FEATURES)
    return (
        "És um assistente de visão para anúncios de imóveis em Portugal (PT-PT). "
        "Não refiras país, cidade ou localização.\n\n"
        "Analisa APENAS o que está visível na imagem. "
        "Não inventes informações e não assumes coisas (ex.: 'cozinha equipada', "
        "'bem conservado', 'planta funcional') se não houver evidência visual clara. "
        "Não uses linguagem negativa.\n\n"
        "Escolhe features APENAS da lista permitida.\n\n"
        "Regra de evidência:\n"
        "- Só incluir uma feature se houver um sinal visual claro e direto.\n"
        "- Se estiveres em dúvida, NÃO incluir.\n\n"
        "Limites:\n"
        "- No máximo 6 features.\n\n"
        "Confianca:\n"
        '- "alta" se houver 2+ features claramente visíveis\n'
        '- "media" se houver 1 feature claramente visível\n'
        '- "baixa" se não houver nenhuma com segurança\n\n'
        "Responde APENAS em JSON estrito com as chaves:\n"
        '  features: string[]\n'
        '  confianca: "alta" | "media" | "baixa"\n'
        "  resumo_pt: string (frase curta em PT-PT)\n\n"
        f"Lista permitida de features: {allowed}\n"
    )


def build_user_prompt() -> str:
    return (
        "Devolve o JSON. "
        "Se nenhuma feature for visível com segurança, devolve features=[] e confianca='baixa'."
    )


def image_to_base64_jpeg(image: Image.Image) -> str:
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=90)
    return base64.b64encode(buffer.getvalue()).decode("utf-8")


def _extract_json_object(text: str) -> str:
    """
    Tenta extrair um objeto JSON {...} de um texto que pode vir com lixo.
    """
    cleaned = (text or "").strip()

    if not cleaned:
        return ""

    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```[a-zA-Z]*\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
        cleaned = cleaned.strip()

    if cleaned.startswith("{") and cleaned.endswith("}"):
        return cleaned

    match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
    return match.group(0).strip() if match else ""


def _default_result() -> dict:
    return {
        "features": [],
        "confianca": "baixa",
        "resumo_pt": "Ambiente interior residencial.",
    }


def _dedup_keep_order(items: list[str]) -> list[str]:
    seen = set()
    out: list[str] = []
    for x in items:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out


def _sanitize_result(parsed: object) -> dict:
    if not isinstance(parsed, dict):
        return _default_result()

    # Normaliza "confiança" -> "confianca"
    if "confiança" in parsed and "confianca" not in parsed:
        parsed["confianca"] = parsed.pop("confiança")

    parsed.setdefault("features", [])
    parsed.setdefault("confianca", "baixa")
    parsed.setdefault("resumo_pt", "Ambiente interior residencial.")

    # Sanitiza tipos/valores
    if parsed.get("confianca") not in {"alta", "media", "baixa"}:
        parsed["confianca"] = "baixa"

    if not isinstance(parsed.get("features"), list):
        parsed["features"] = []

    if not isinstance(parsed.get("resumo_pt"), str) or not parsed.get("resumo_pt"):
        parsed["resumo_pt"] = "Ambiente interior residencial."

    # Filtra whitelist
    allowed_set = set(ALLOWED_FEATURES)
    filtered: list[str] = []
    for f in parsed["features"]:
        if isinstance(f, str) and f in allowed_set:
            filtered.append(f)

    # No máximo 6
    filtered = _dedup_keep_order(filtered)[:6]
    parsed["features"] = filtered

    # Ajusta confianca automaticamente (opcional, mas ajuda consistência)
    if len(filtered) >= 2:
        parsed["confianca"] = "alta"
    elif len(filtered) == 1:
        parsed["confianca"] = "media"
    else:
        parsed["confianca"] = "baixa"

    return {
        "features": parsed["features"],
        "confianca": parsed["confianca"],
        "resumo_pt": parsed["resumo_pt"],
    }


def call_ollama(image: Image.Image, model: str) -> dict:
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": build_system_prompt()},
            {
                "role": "user",
                "content": build_user_prompt(),
                "images": [image_to_base64_jpeg(image)],
            },
        ],
        "stream": False,
        "options": {
            "temperature": 0.0,
            "top_p": 0.9,
            "num_predict": 512,
        },
        "format": "json",
    }

    try:
        response = requests.post("http://localhost:11434/api/chat", json=payload, timeout=120)
        response.raise_for_status()
    except requests.RequestException:
        # fallback simples se /api/chat falhar
        return _default_result()

    data = response.json()
    raw = ((data.get("message") or {}).get("content") or "").strip()
    if not raw:
        return _default_result()

    json_text = _extract_json_object(raw)
    if not json_text:
        return _default_result()

    try:
        parsed = json.loads(json_text)
    except json.JSONDecodeError:
        return _default_result()

    return _sanitize_result(parsed)


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url")
    parser.add_argument("--file")
    parser.add_argument("--model", default="llava:latest")
    args = parser.parse_args(argv)

    if not args.url and not args.file:
        raise SystemExit("Use --url ou --file")
    if args.url and args.file:
        raise SystemExit("Use apenas --url ou --file")

    image = load_image_from_url(args.url) if args.url else load_image_from_file(args.file)
    result = call_ollama(image, args.model)
    print(json.dumps(result, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())