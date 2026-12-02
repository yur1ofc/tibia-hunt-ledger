#!/usr/bin/env node
/**
 * Rotação da service account do Firebase (FIREBASE_PRIVATE_KEY) sem expor a chave.
 *
 * Uso:
 *   1. Baixe o novo JSON em Project Settings → Service Accounts → Generate new private key
 *      (salve FORA do repositório ou dentro dele temporariamente — o script apaga ao final).
 *   2. Rode:  node scripts/rotate-firebase-key.mjs "C:\caminho\da\nova-chave.json"
 *
 * O que faz:
 *   - Lê private_key / client_email / project_id do JSON;
 *   - Atualiza .env.local (chave escrita com \n literais, como o firebase-admin.ts espera);
 *   - Atualiza as variáveis FIREBASE_PRIVATE_KEY / FIREBASE_CLIENT_EMAIL / FIREBASE_PROJECT_ID
 *     na Vercel nos ambientes production, preview e development via stdin (a chave nunca é impressa);
 *   - Apaga o JSON temporário ao final.
 *
 * Pré-requisitos: `vercel login` e `vercel link` já feitos neste diretório.
 * NUNCA commite o JSON da chave nem o .env.local (já estão no .gitignore).
 */
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const jsonPath = process.argv[2];
if (!jsonPath || !existsSync(jsonPath)) {
  console.error("Uso: node scripts/rotate-firebase-key.mjs <caminho-do-json-da-chave>");
  process.exit(1);
}

const raw = readFileSync(resolve(jsonPath), "utf8");
let key;
try {
  key = JSON.parse(raw);
} catch {
  console.error("Arquivo não é um JSON válido.");
  process.exit(1);
}

const privateKey = key.private_key;
const clientEmail = key.client_email;
const projectId = key.project_id;
if (!privateKey || !clientEmail || !projectId) {
  console.error("JSON não contém private_key / client_email / project_id.");
  process.exit(1);
}

// ── 1) Atualiza .env.local (chave com \n literais, formato esperado pelo firebase-admin.ts)
const envLocalPath = resolve(".env.local");
const envLocal = existsSync(envLocalPath) ? readFileSync(envLocalPath, "utf8") : "";
const escapedKey = privateKey.replace(/\n/g, "\\n");
const upsert = (content, name, value) => {
  const line = `${name}="${value}"`;
  const re = new RegExp(`^${name}=.*$`, "m");
  return re.test(content) ? content.replace(re, line) : `${content.replace(/\s*$/, "")}\n${line}\n`;
};
let next = upsert(envLocal, "FIREBASE_PROJECT_ID", projectId);
next = upsert(next, "FIREBASE_CLIENT_EMAIL", clientEmail);
next = upsert(next, "FIREBASE_PRIVATE_KEY", escapedKey);
writeFileSync(envLocalPath, next, "utf8");
console.log("✔ .env.local atualizado (FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY)");

// ── 2) Atualiza variáveis na Vercel (production, preview, development) via stdin — sem imprimir a chave
function vercelEnv(varName, value, target) {
  // remove a entrada existente (se houver) e recria lendo o valor do stdin
  spawnSync("vercel", ["env", "rm", varName, target, "--yes"], { stdio: "ignore" });
  const result = spawnSync("vercel", ["env", "add", varName, target], {
    input: value,
    stdio: ["pipe", "ignore", "pipe"],
    encoding: "utf8",
  });
  if (result.status === 0) {
    console.log(`✔ Vercel: ${varName} atualizada em ${target}`);
    return true;
  }
  const err = (result.stderr ?? "").replace(privateKey, "***REDACTED***").replace(/\n/g, " ");
  console.error(`✘ Vercel: falha ao atualizar ${varName} em ${target}: ${err}`);
  return false;
}

let ok = true;
for (const target of ["production", "preview", "development"]) {
  ok = vercelEnv("FIREBASE_PRIVATE_KEY", privateKey, target) && ok;
  ok = vercelEnv("FIREBASE_CLIENT_EMAIL", clientEmail, target) && ok;
  ok = vercelEnv("FIREBASE_PROJECT_ID", projectId, target) && ok;
}

// ── 3) Apaga o JSON temporário
try {
  unlinkSync(resolve(jsonPath));
  console.log("✔ JSON temporário da chave apagado:", jsonPath);
} catch {
  console.error("⚠ Não consegui apagar o JSON — apague manualmente:", jsonPath);
}

if (!ok) {
  console.error("\nNem todas as variáveis da Vercel foram atualizadas. Refaça o login/link se necessário.");
  process.exit(1);
}
console.log("\nPronto. A chave antiga foi substituída em .env.local e na Vercel. A chave antiga deve ser REVOGADA no Firebase Console (Project Settings → Service Accounts).");
