#!/usr/bin/env node
/**
 * HireFlow AI-shortlist demo verification (read + score-run only).
 *
 * Author: S M Samiul Hasan (samiul branch demo tooling).
 *
 * Prereqs: backend running, prisma migrate deploy + prisma/seed.ts done,
 * then seed-demo-data.mjs done. Usage:
 *
 *   API_BASE_URL=http://localhost:4000/api/v1 \
 *   ORGANIZATION_ID=<from seed output> JOB_ID=<from seed output> \
 *   node demo-seed/verify-demo.mjs
 *
 * ORGANIZATION_ID / JOB_ID may be omitted: the script then discovers the
 * "hireflow-demo" org via GET /organizations and the demo job via
 * GET /public/jobs (jobCode DEMO-BE-NODE-001).
 *
 * Login: DEMO_EMAIL (default recruiter@hireflow.test) /
 * DEMO_PASSWORD (default: the documented local-demo seed password from
 * DEMO.md — override via env anywhere that is not a throwaway demo DB).
 * The password and access token are never printed.
 *
 * NOTE on the run body: DEMO.md shows { "force": true }, but the actual
 * validation (ai-shortlisting.validation.ts) is strict and only accepts
 * { "applicationIds": [...] } — sending `force` is a 400. Every run
 * re-scores all active applications anyway (append-only score rows), so
 * this script sends {}.
 */
const API_BASE_URL = (process.env.API_BASE_URL ?? "http://localhost:4000/api/v1").replace(/\/$/, "");
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? "recruiter@hireflow.test";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "HireFlow@2026"; // DEMO.md seed password, demo DBs only
const ORG_SLUG = "hireflow-demo";
const JOB_CODE = "DEMO-BE-NODE-001";

/** Expected breakdown.ruleScore per demo candidate (see seed-demo-data.mjs). */
const EXPECTED_RULE_SCORES = {
  "demo.nadia@hireflow.test": 94,
  "demo.arif@hireflow.test": 83,
  "demo.tanvir@hireflow.test": 69,
  "demo.sharmin@hireflow.test": 47,
  "demo.rakib@hireflow.test": 27,
  "demo.farhana@hireflow.test": 4,
};

let failures = 0;
function check(label, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
}

async function api(path, { method = "GET", token, organizationId, body } = {}) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  if (organizationId) headers["x-organization-id"] = organizationId;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* keep null; reported below */
  }
  if (!response.ok || !json?.success) {
    throw new Error(
      `${method} ${path} -> HTTP ${response.status}: ${text.slice(0, 500)}`,
    );
  }
  return json.data;
}

async function main() {
  console.log(`Verifying HireFlow demo against ${API_BASE_URL}`);

  // 1. Login as the seeded recruiter.
  const login = await api("/auth/login", {
    method: "POST",
    body: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
  });
  const token = login.accessToken;
  check("login as recruiter", Boolean(token), DEMO_EMAIL);
  if (!token) throw new Error("Login response had no accessToken");

  // 2. Resolve organization + job (env first, discovery fallback).
  let organizationId = process.env.ORGANIZATION_ID;
  if (!organizationId) {
    const orgs = await api(`/organizations?search=${ORG_SLUG}&limit=20`, { token });
    const org = (orgs.items ?? []).find((o) => o.slug === ORG_SLUG);
    if (!org) throw new Error(`Organization "${ORG_SLUG}" not found; run prisma/seed.ts`);
    organizationId = org.id;
  }
  let jobId = process.env.JOB_ID;
  if (!jobId) {
    const jobs = await api("/public/jobs?limit=50", {});
    const job = (jobs.items ?? []).find((j) => j.jobCode === JOB_CODE);
    if (!job) {
      throw new Error(
        `Published job ${JOB_CODE} not found via /public/jobs; run seed-demo-data.mjs ` +
          "(or pass JOB_ID from its output)",
      );
    }
    jobId = job.id;
  }
  console.log(`  organizationId=${organizationId}`);
  console.log(`  jobId=${jobId}`);

  // 3. Run AI shortlisting for every active application on the job.
  const run = await api(`/jobs/${jobId}/ai-shortlist/run`, {
    method: "POST",
    token,
    organizationId,
    body: {},
  });
  check(
    "POST ai-shortlist/run scored the demo applicants",
    run.total >= 6 && run.scored >= 6,
    `total=${run.total} scored=${run.scored} insufficientData=${run.insufficientData} model=${run.modelVersion}`,
  );

  // 4. Load the ranked board.
  const board = await api(`/jobs/${jobId}/ai-shortlist?page=1&limit=20`, {
    token,
    organizationId,
  });
  const items = board.items ?? [];
  check("GET ai-shortlist returns applicants", items.length >= 6, `total=${board.pagination?.total}`);

  console.log("\nRanked shortlist (best match first):");
  for (const item of items) {
    const score = item.aiScore;
    const effective = score?.effectiveScore ?? null;
    console.log(
      `  #${item.rank ?? "-"} ${item.application.candidate.fullName} ` +
        `<${item.application.candidate.email}> score=${effective ?? "n/a"} ` +
        `source=${score?.source ?? "unscored"} status=${item.application.status}`,
    );
    if (score) {
      console.log(`      matched: ${score.matchedSkills.join(", ") || "(none)"}`);
      console.log(`      missing: ${score.missingSkills.join(", ") || "(none)"}`);
    }
  }

  // 5. Assertions: demo candidates present, scored, ranked descending,
  //    deterministic rule scores exact, stages untouched (still APPLIED
  //    unless a human moved them after seeding).
  const byEmail = new Map(items.map((i) => [i.application.candidate.email, i]));
  for (const [email, expected] of Object.entries(EXPECTED_RULE_SCORES)) {
    const item = byEmail.get(email);
    check(`demo candidate present: ${email}`, Boolean(item));
    if (!item) continue;
    check(
      `  scored: ${email}`,
      item.aiScore?.status === "scored" && item.aiScore?.effectiveScore != null,
      `effectiveScore=${item.aiScore?.effectiveScore} source=${item.aiScore?.source}`,
    );
    const ruleScore = item.aiScore?.breakdown?.ruleScore;
    if (ruleScore !== undefined && ruleScore !== null) {
      check(`  rule score exact: ${email}`, ruleScore === expected, `ruleScore=${ruleScore} expected=${expected}`);
    }
  }

  const effectiveScores = items
    .map((i) => i.aiScore?.effectiveScore)
    .filter((s) => s !== null && s !== undefined);
  const descending = effectiveScores.every((s, idx) => idx === 0 || effectiveScores[idx - 1] >= s);
  check("board is ranked best-match first", descending, effectiveScores.join(" >= "));

  const demoItems = items.filter((i) => i.application.candidate.email in EXPECTED_RULE_SCORES);
  const topDemo = demoItems[0];
  check(
    "strongest demo candidate ranks first among demo applicants",
    topDemo?.application.candidate.email === "demo.nadia@hireflow.test",
    topDemo?.application.candidate.email ?? "none",
  );

  console.log(
    failures === 0
      ? "\nDemo verification PASSED."
      : `\nDemo verification FAILED (${failures} check(s)).`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(`\nDemo verification error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
