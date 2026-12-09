import { defineConfig } from "vitest/config";
export default defineConfig({ test: { env: { SUPABASE_URL: "http://localhost", SUPABASE_SERVICE_ROLE_KEY: "test" } } });
