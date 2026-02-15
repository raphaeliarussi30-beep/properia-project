from __future__ import annotations

import random
import uuid
import psycopg2
from psycopg2.extras import execute_values, Json

DATABASE_URL = "postgresql://properia:properia@localhost:5432/properia?schema=public"

INTENTS = [
    "familyFriendly",
    "nearSchools",
    "nearParks",
    "quietArea",
    "petFriendly",
    "nearMetro",
]

TEMPLATES = {
    "familyFriendly": [
        "quero um lugar para minha família",
        "morar com meus filhos",
        "casa para criar os filhos",
        "apartamento para família",
        "morar com crianças",
        "viver com os miúdos",
        "ap para criar os filhos",
    ],
    "nearSchools": [
        "perto de escolas",
        "próximo a escolas",
        "perto do colégio",
        "perto da universidade",
    ],
    "nearParks": [
        "perto de parques",
        "perto do parque",
        "zona verde",
        "perto do jardim",
    ],
    "quietArea": [
        "zona tranquila",
        "rua calma",
        "ambiente sossegado",
        "bairro silencioso",
    ],
    "petFriendly": [
        "aceita pets",
        "pet friendly",
        "posso ter cachorro",
        "permitido animais",
    ],
    "nearMetro": [
        "perto do metro",
        "próximo ao metrô",
        "perto da estação",
        "fácil acesso ao metro",
    ],
}

BASES = [
    "quero um apartamento",
    "procuro casa",
    "busco moradia",
    "quero um lugar",
    "preciso de um sitio",
    "preciso de um sítio",
    "quero um ap",
    "busco um ap",
    "quero viver",
    "quero morar",
]

CITIES = [
    "Lisboa",
    "Porto",
    "Braga",
    "Coimbra",
    "Faro",
    "Setúbal",
    "Aveiro",
    "Viseu",
    "Guimarães",
    "Évora",
    "Leiria",
    "Cascais",
    "Sintra",
    "Almada",
    "Oeiras",
]

NEGATIVE_PROMPTS = [
    "vou pra disney",
    "quero comprar um carro",
    "melhor restaurante italiano",
    "passagem para madrid",
    "hotel em paris",
    "melhor smartphone",
    "curso de python",
    "trabalho remoto em tecnologia",
    "como cozinhar massa carbonara",
    "dicas para academia",
    "tempo em lisboa",
    "resultado do jogo",
    "noticias de economia",
    "preço do bitcoin",
    "melhor notebook",
]


def normalize_db_url(url: str) -> str:
    return url.split("?", 1)[0]


def build_prompt(intents: list[str]) -> str:
    base = random.choice(BASES)
    city = random.choice(CITIES)
    parts = [base, f"em {city}"]
    for intent in intents:
        parts.append(random.choice(TEMPLATES[intent]))
    return " ".join(parts)


def generate_rows(count: int = 1000):
    rows = []
    for _ in range(count):
        if random.random() < 0.35:
            query = random.choice(NEGATIVE_PROMPTS)
            labels = []
        else:
            intent_count = random.choice([1, 2, 3])
            intents = random.sample(INTENTS, k=intent_count)
            query = build_prompt(intents)
            labels = intents
        rows.append((query, {"intents": labels}))
    return rows


def main():
    rows = generate_rows()
    conn = psycopg2.connect(normalize_db_url(DATABASE_URL))
    try:
        with conn.cursor() as cur:
            payload = [(row[0], Json(row[1]), False) for row in rows]
            payload = [(str(uuid.uuid4()), row[0], Json(row[1]), False) for row in rows]
            execute_values(
                cur,
                """
                INSERT INTO training_examples (id, query_text, labels_json, used_in_training)
                VALUES %s
                """,
                payload,
                template="(%s, %s, %s, %s)",
                page_size=200,
            )
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    main()
