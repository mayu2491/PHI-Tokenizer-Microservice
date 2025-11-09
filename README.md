# PHI Tokenizer Service

The **phi-tokenizer-service** is a lightweight Node.js microservice that provides deterministic pseudonymization for medical record numbers, patient names, and dates of birth. It exposes HTTP endpoints for tokenization and privileged detokenization, enforces simple RBAC via API keys, and supports Redis-backed rate limiting.

## Features

- **Deterministic PBKDF2-HMAC-SHA256 tokens** with per-field peppers and optional organization-specific salt derivation.
- **Versioned, fixed-length Base64URL tokens** (e.g., `v1_...`).
- **RBAC-protected detokenization** that requires an API key with the `admin` scope.
- **Security middleware**: CORS, security headers, request logging with Pino-style JSON output, and sensitive field redaction.
- **Rate limiting** with Redis fallback to in-memory counters when Redis is unreachable.
- **CLI utility** for local token generation.
- **Docker & Docker Compose** definitions (service + Redis).
- **Node test suite** ensuring deterministic output and basic collision resistance.

## Getting Started

### Prerequisites

- Node.js 22+
- Redis (local instance or via Docker Compose)

### Configuration

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Update the file with strong, secret pepper values and your API key definition. The API key format is `scope1|scope2:actual-secret`. To allow detokenization you must include the `admin` scope (for example `admin|tokenize:supersecret-key`).

Key variables:

- `PEPPER_MRN`, `PEPPER_NAME`, `PEPPER_DOB`: Strong per-field peppers kept secret.
- `PBKDF2_ITERATIONS`: Use a high iteration count (150000+ recommended for production).
- `API_KEY`: Colon-delimited scopes and secret.
- `TOKENIZER_VERSION`: Version prefix used in issued tokens (defaults to `v1`).
- `RATE_LIMIT_*`, `REDIS_*`: Rate limiting controls.

### Install & Build

This repository includes a minimal `pino` implementation to avoid external package downloads. Build the TypeScript sources before running:

```bash
npm run build
```

### Running Locally

```bash
npm start
```

The service listens on `http://0.0.0.0:3000` by default.

### API Usage

All requests require the configured API key in the `Authorization` header using the Bearer scheme.

#### Tokenize

```bash
curl -X POST http://localhost:3000/tokenize \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-secret-key>" \
  -d '{
        "mrn": "123456",
        "firstName": "Alice",
        "lastName": "Smith",
        "dob": "1990-01-01",
        "organizationId": "org-1"
      }'
```

Response:

```json
{
  "mrnToken": "v1_...",
  "nameToken": "v1_...",
  "dobToken": "v1_..."
}
```

#### Detokenize (Admin scope only)

```bash
curl -X POST http://localhost:3000/detokenize \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-secret-key>" \
  -d '{ "token": "v1_..." }'
```

Response:

```json
{
  "field": "mrn",
  "value": "123456",
  "organizationId": "org-1"
}
```

### CLI Utility

Generate tokens locally without the HTTP layer:

```bash
node dist/bin/tokenize.js \
  --mrn 123456 \
  --firstName Alice \
  --lastName Smith \
  --dob 1990-01-01 \
  --organizationId org-1
```

The CLI respects the same environment variables as the service.

### Docker

Build and run using Docker Compose:

```bash
docker compose up --build
```

This launches the tokenizer service and a Redis instance. The service container reads configuration from `.env`.

### Testing

```bash
npm test
```

The Node test suite validates deterministic output and checks that simple input variations do not collide.

## Security Considerations & Threat Model Notes

- **Secrets management**: Peppers and API keys must be managed securely (use a secret manager). Never commit real values.
- **PBKDF2 parameters**: Iteration count should be tuned based on hardware capabilities. Tests use a reduced iteration count for speed, but production should retain the configured high value.
- **Token storage**: Detokenization currently relies on an in-memory map for demonstration. In production you must use an encrypted, durable store with strict access controls.
- **Replay & brute force**: Rate limiting is enforced per client IP using Redis. Ensure Redis is protected (authentication, network isolation) to prevent tampering or enumeration.
- **Transport security**: Terminate TLS in front of the service (e.g., via ingress controller or reverse proxy) to protect PHI in transit.
- **Audit logging**: Logs include request IDs and redact known PHI fields. Forward logs to a centralized, access-controlled system.
- **Scope separation**: Issue unique API keys per integration. Restrict detokenization to trusted services by excluding the `admin` scope where unnecessary.

## Project Structure

```
.
├── bin/                 # CLI entry point
├── dist/                # Compiled JavaScript output
├── src/                 # TypeScript source
│   ├── config/          # Environment & config loader
│   ├── http/            # HTTP server and routing
│   ├── security/        # Auth, helmet, rate limiting
│   ├── storage/         # In-memory token store
│   ├── tokenization/    # PBKDF2 token generation
│   └── utils/           # Logging, helpers, Redis client
├── tests/               # Node test files
├── docker-compose.yml   # Service + Redis stack
├── Dockerfile           # Container definition
└── .env.example         # Configuration template
```

## Troubleshooting

- **Redis unavailable**: The service automatically falls back to in-memory rate limiting. Logs contain warnings when Redis connectivity fails.
- **Performance tuning**: Increase CPU resources or adjust PBKDF2 iterations if latency becomes unacceptable.
- **Missing dependencies**: This project vendors required runtime pieces (e.g., a minimal `pino`) to run in restricted environments without npm installs.

## License

MIT License.
