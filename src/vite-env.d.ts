/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AUTHSERVICE_BASE_URL?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_RLS_RBAC_APP_URL?: string;
  readonly VITE_WORKFLOW_ENGINE_APP_URL?: string;
  readonly VITE_WORKFLOW_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

