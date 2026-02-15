# Search Engine Backend

Esqueleto inicial do backend da engine de busca com:

- Spring Boot
- Java 21
- Maven
- PostgreSQL
- DDD + Clean Architecture (camadas separadas)

## Rodar localmente

```bash
cd search-engine-backend
mvn spring-boot:run
```

Servidor sobe na porta `8081`.

## Configurar PostgreSQL

Por padrão, a aplicação usa:

- `DB_URL=jdbc:postgresql://localhost:5432/properia`
- `DB_USER=postgres`
- `DB_PASSWORD=postgres`

Você pode sobrescrever por variáveis de ambiente:

```bash
export DB_URL=jdbc:postgresql://localhost:5432/seu_banco
export DB_USER=seu_usuario
export DB_PASSWORD=sua_senha
```

## Endpoint de teste

`GET /api/test`

Exemplo:

```bash
curl http://localhost:8081/api/test
```

Resposta esperada:

```json
{
  "service": "search-engine-backend",
  "status": "ok",
  "timestamp": "2026-02-12T12:00:00Z"
}
```

## Endpoint de teste do banco

`GET /api/test/db`

Exemplo:

```bash
curl http://localhost:8081/api/test/db
```

Resposta esperada:

```json
{
  "database": "postgresql",
  "status": "up",
  "timestamp": "2026-02-12T12:00:00Z"
}
```

## CRUD de Listings

Base path: `GET/POST /api/listings`

- `POST /api/listings`
- `GET /api/listings`
- `GET /api/listings/{id}`
- `PUT /api/listings/{id}`
- `DELETE /api/listings/{id}`

## Parser de Prompt

- `POST /api/parser/intent`

Exemplo:

```bash
curl -X POST http://localhost:8081/api/parser/intent \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Quero arrendar T3 em Lisboa, até 1500, raio de 1km, perto do metro e evitar bares"}'
```
