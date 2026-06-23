import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

let loaded = false;

export function loadEnv(): void {
  if (loaded) {
    return;
  }

  const currentFileDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
    path.resolve(process.cwd(), "../../.env"),
    path.resolve(currentFileDir, "../../../../.env"),
    path.resolve(currentFileDir, "../../../.env"),
  ];

  for (const envPath of candidates) {
    if (!existsSync(envPath)) {
      continue;
    }

    dotenv.config({ path: envPath, override: false });
    loaded = true;
    return;
  }

  // Load default behavior as fallback to preserve existing dotenv semantics.
  dotenv.config();
  loaded = true;
}
