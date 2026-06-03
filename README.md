# V-Track - Frontend Client

React frontend application for the V-Track Platform.

## Structure

```
client/src/
├── components/      # Reusable React components
├── pages/          # Page components (routes)
├── services/       # API service functions
├── hooks/          # Custom React hooks
├── contexts/       # React contexts (Auth, etc.)
├── utils/          # Utility functions
└── styles/         # Theme and global styles
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

   **API base** defaults in code:

   - Auth APIs: `http://localhost:8083/api` (`VITE_AUTHSERVICE_BASE_URL`)
   - Main REST APIs: `http://localhost:8080/api` (`VITE_API_BASE_URL`)

   - `VITE_AUTHSERVICE_BASE_URL` — auth service base including `/api` (e.g. `http://localhost:8083/api`).
   - `VITE_API_BASE_URL` — main REST API base including `/api` (e.g. `http://localhost:8080/api` or same-origin `/api` with a Vite proxy).
   - `VITE_API_BASE_URL` — legacy host only for main REST APIs; app appends `/api`.

   Types: `src/types/auth.ts`. Resolver: `src/config/env.ts`.

3. Start development server:
   ```bash
   npm start
   ```

   The app will open at http://localhost:3000

## Building for Production

```bash
npm run build
```

This creates an optimized production build in the `build/` folder.

## Authentication API (backend contract)

All paths are relative to the auth service base (e.g. `POST http://localhost:8083/api/auth/login`).

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/auth/login` | Email/password — body `{ email, password }`; response includes `accessToken` or `token`, optional `refreshToken`. |
| `GET` | `/auth/sso/providers` | JSON array of `{ key, displayName, loginUrl? }` for SSO buttons. |
| `GET` | `/auth/sso/login-url` | Query: `provider`, `mode`, `redirectUri` — response `loginUrl` or `authorizationUrl`. |
| `GET` | `/auth/sso/callback` | Query: `provider`, `code`, `state`, `redirectUri` — completes SSO; returns tokens (and optional `user`). |
| `GET` | `/auth/me` | Session: `Authorization: Bearer <access>` or cookies. |
| `POST` | `/auth/logout` | End session (e.g. 204 + clear cookies). |

SSO redirect target for this app: **`{origin}/auth/callback`** (see `getSsoCallbackAbsoluteUrl()` in `src/config/env.ts`).

## Modules

Each UI module (Viewer, Credit, Admin) will add:
- Pages in `src/pages/`
- Components in `src/components/`
- Services in `src/services/`
- Routes in `src/App.js`

