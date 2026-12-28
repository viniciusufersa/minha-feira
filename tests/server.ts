import type { FullConfig } from "@playwright/test";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

export default async function start(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL!);
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      url.hostname,
      "-p",
      url.port,
    ],
    {
      windowsHide: true,
      stdio: "inherit",
      env: { ...process.env, SCAN_TOKEN: "", GEMINI_API_KEY: "" },
    },
  );
  const close = () => {
    server.kill();
  };
  for (let attempt = 0; attempt < 60; attempt++) {
    await delay(250);
    if (server.exitCode !== null)
      throw Error("Servidor de testes indisponível");
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(1500) })).ok)
        return close;
    } catch (error) {
      if (!(error instanceof TypeError)) {
        close();
        throw error;
      }
    }
  }
  close();
  throw Error("Tempo esgotado ao iniciar o servidor de testes");
}
