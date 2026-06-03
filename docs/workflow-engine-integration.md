# Workflow engine integration — implementation guide

This document describes how **V-Track (collateral valuation frontend)** integrates with the workflow engine so another application team can implement the same patterns.

## 1. Architecture at a glance

There are **two backends** in play:

| Layer | Role |
|--------|------|
| **Host application API** | Your main product API (e.g. V-Track). Issues the app JWT (`token`), may expose admin routes that forward workflow calls using a workflow token. |
| **Workflow engine API** | Separate service. Runtime workflow calls go to `{WORKFLOW_BASE}/api/...` with a **workflow JWT** stored as `workflow-token`. |

The browser typically stores **two** tokens: the host app token and the workflow token.

```mermaid
sequenceDiagram
  participant User
  participant HostFE as Host frontend
  participant HostAPI as Host API
  participant WF as Workflow API

  User->>HostFE: Login (e.g. Azure AD / OAuth)
  HostFE->>HostAPI: Exchange / callback → app JWT
  HostFE->>HostFE: localStorage token = app JWT
  HostFE->>WF: POST /api/auth/login { email, password }
  WF-->>HostFE: workflow JWT
  HostFE->>HostFE: localStorage workflow-token = workflow JWT
  HostFE->>WF: GET/POST /api/... Authorization Bearer workflow-token
  HostFE->>HostAPI: Mutations that trigger workflow Authorization Bearer app JWT + X-Workflow-Token
```

## 2. Configuration

Frontend environment variables used in this repo:

| Variable | Purpose |
|----------|---------|
| `VITE_WORKFLOW_API_URL` | Base URL of the workflow engine **without** trailing `/api` (the HTTP client prefixes `/api`). |
| `VITE_WORKFLOW_ENGINE_APP_URL` | (Optional) URL of the workflow SPA when embedding in an iframe. |
| `VITE_API_BASE_URL` | Host application API base URL (separate from the workflow engine). |

Code references: `getWorkflowApiUrl()` in `src/workflow/services/workflowApiClient.js`, iframe URL in `src/pages/WorkflowEnginePage.tsx`, host API in `src/services/api/client.js`.

## 3. Step A — After host login: obtain the workflow token

**When:** Immediately after the user has a valid host identity (same moment you persist the app JWT).

**Endpoint:** `POST {VITE_WORKFLOW_API_URL}/api/auth/login`

**Request body (as implemented today):**

```json
{
  "email": "<user's email>",
  "password": "123"
}
```

**Response handling:** Read the JWT from one of: `token`, `data.token`, or `accessToken` (see `loginWorkflow` in `src/services/api/authService.js`).

**Storage:** `localStorage` key **`workflow-token`**.

**Where this app calls it:**

- OAuth callback after storing the app token: `src/pages/AuthCallbackPage.tsx`
- Session restore when a stored app token is valid: `src/contexts/AuthContext.js` (`checkAuth`)

**Logout:** Remove **`workflow-token`** when the user logs out of the host app (`src/contexts/AuthContext.js`).

**Security note:** The fixed password `123` is the current integration convention. Confirm with the workflow platform team whether this remains acceptable for your environment or must be replaced (e.g. service account, signed assertion, or alternate auth).

## 4. Step B — Calling the workflow engine from the browser

Use an HTTP client with base URL **`{WORKFLOW_BASE}/api`** and attach:

```http
Authorization: Bearer <workflow-token>
Content-Type: application/json
```

This app also sets `withCredentials: true` on that client for optional cookie use (`src/workflow/services/workflowApiClient.js`).

### Endpoints used by this frontend

All paths are relative to `{WORKFLOW_BASE}/api`.

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/work-items/submit` | Create/submit a work item; can start a workflow |
| `GET` | `/work-items/{workItemId}/workflow-progress` | Progress for status / diagrams |
| `GET` | `/workflow-definitions` | List definitions (admin UI / mappings) |
| `GET` | `/workflow-definitions/{workflowId}` | Definition detail |
| `POST` | `/tasks/search?page=&size=` | Paginated task inbox (filters in body) |
| `POST` | `/tasks/{taskId}/actions` | Approve/reject |

### Work item submit payload

Fields expected by `submitWorkitem` in `src/workflow/services/workitemService.js`:

| Field | Description |
|-------|-------------|
| `type` | Work item type (e.g. asset type name) |
| `contentRef` | Reference URL or identifier for the workflow |
| `variables` | Workflow variables object |
| `startWorkflow` | Whether to start the workflow |
| `workflowDefId` | Workflow definition ID |

### Task search / approvals

In this app, `approverId` for task search is the **user’s email** (`src/workflow/pages/ApprovalPage.tsx`). Align with how approvers are identified in the workflow engine.

## 5. Step C — Host API calls that need the workflow token

Some **host** API routes expect the browser to send **both**:

- App JWT: `Authorization: Bearer <host-token>`
- Workflow JWT: `X-Workflow-Token: <workflow-token>`

The host backend can then call the workflow engine on behalf of the user. The paths that attach `X-Workflow-Token` in this client are defined in `isWorkflowTokenRequired` in `src/services/api/client.js` (selected `POST`/`PATCH`/`DELETE` on assets, config, and user role endpoints).

Integrating applications should either mirror this contract or implement workflow calls **server-side** with a service credential instead of forwarding a client header.

## 6. Optional — Embedded workflow UI

If the workflow engine provides its own web app:

1. Set `VITE_WORKFLOW_ENGINE_APP_URL` to that app’s origin.
2. Load it in an iframe and append the token: `?token=<url-encoded workflow-token>` (see `src/pages/WorkflowEnginePage.tsx`).

The workflow SPA must read and use that query parameter (workflow team responsibility).

## 7. Admin / mapping configuration (host API)

Entity-to-workflow **mapping** is configured through the **host** API under `/api/admin/workflow-config/...` (`src/services/api/workflowConfigService.js`). Loading workflow templates for dropdowns still uses **`GET /api/workflow-definitions`** on the workflow engine with the workflow token.

## 8. CORS and cookies

Because the browser may call the workflow API directly, the workflow engine must allow your frontend **origin** (CORS). Cookie-based cross-origin auth requires compatible `SameSite` and domain settings; this integration primarily relies on the **Bearer** token.

## 9. Integration checklist

1. Configure workflow base URL (equivalent to `VITE_WORKFLOW_API_URL`).
2. After successful host login, call `POST /api/auth/login` with credentials agreed with the workflow team; store **`workflow-token`** in `localStorage`.
3. Use **`Authorization: Bearer <workflow-token>`** for all workflow `/api/*` calls from the browser.
4. If the host backend starts workflows or enforces maker-checker on mutations, implement **`X-Workflow-Token`** on the agreed host routes, or move that logic server-side with a service token.
5. For approvals inbox, use an **`approverId`** consistent with Workflow Mappings (here: email).
6. For “start workflow when entity is created,” either:
   - call **`POST /api/work-items/submit`** with `startWorkflow: true` and the correct `workflowDefId` / `type` / `variables`, or
   - handle creation on the **host backend** and start the workflow there (aligned with the `X-Workflow-Token` pattern).

## 10. Source files (quick map)

| Area | File(s) |
|------|---------|
| Workflow API base URL & axios client | `src/workflow/services/workflowApiClient.js` |
| Workflow login after host auth | `src/services/api/authService.js` (`loginWorkflow`) |
| Callback + session restore | `src/pages/AuthCallbackPage.tsx`, `src/contexts/AuthContext.js` |
| Host client + `X-Workflow-Token` | `src/services/api/client.js` |
| Work items & definitions | `src/workflow/services/workitemService.js` |
| Tasks / approvals | `src/workflow/services/taskService.js`, `src/workflow/pages/ApprovalPage.tsx` |
| Admin workflow config (host API) | `src/services/api/workflowConfigService.js` |
| Embedded workflow app | `src/pages/WorkflowEnginePage.tsx` |
