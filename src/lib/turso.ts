import { createClient } from "@libsql/client";

function createTursoClient() {
  const url = process.env.TURSO_CONNECTION_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url || !authToken) {
    return new Proxy(
      {},
      {
        get() {
          throw new Error(
            "Turso environment variables are not configured. Define TURSO_CONNECTION_URL and TURSO_AUTH_TOKEN."
          );
        },
      }
    ) as ReturnType<typeof createClient>;
  }

  return createClient({ url, authToken });
}

export const turso = createTursoClient();