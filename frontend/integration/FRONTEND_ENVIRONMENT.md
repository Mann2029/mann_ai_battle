# Frontend environment

Use `.env.example` as the public configuration template:

```dotenv
VITE_APP_NAME="CampusOne AI"
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_ENABLE_MOCKS=false
VITE_DEFAULT_LANGUAGE=en
```

Mocks are opt-in during development and disabled in production by `src/config/env.ts`. Do not add database passwords, Gemini API keys, JWT signing secrets or private credentials to `VITE_` variables.
