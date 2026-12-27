#!/usr/bin/env node
/**
 * HireFlow AI-shortlist demo seed (idempotent).
 *
 * Author: S M Samiul Hasan (samiul branch demo tooling).
 *
 * Run AFTER, in HireFlow-Backend:
 *   npm run prisma:generate
 *   npx prisma migrate deploy        # or: npm run prisma:deploy
 *   npm run prisma:seed              # creates "HireFlow Demo" org + role accounts
 *
 * Then, with DATABASE_URL in the environment (never hardcode or print it):
 *   DATABASE_URL=... node demo-seed/seed-demo-data.mjs
 * If DATABASE_URL is not in the environment, HireFlow-Backend/.env is read
 * for it (value is never logged). `--dry-run` prints the plan and exits
 * without connecting to any database.
 *
 * Startup use (demo-seed branch on Render, idempotent, demo data only):
 *   Start Command:
 *     node dist/prisma/seed.js && node demo-seed/seed-demo-data.mjs && node dist/src/server.js
 *   (dist/prisma/seed.js is prisma/seed.ts compiled by `npm run build`;
 *   it creates the HireFlow Demo org + role accounts this script needs.
 *   Set DEMO_SEED=0 to skip this script's writes at startup.)
 *
 * What it creates / resets (safe to re-run; keyed on stable unique values):
 *   - 1 PUBLISHED job in the seeded "HireFlow Demo" org
 *     (slug backend-developer-nodejs-demo, jobCode DEMO-BE-NODE-001),
 *     createdBy = recruiter@hireflow.test, hiringManager =
 *     hiringmanager@hireflow.test when that seeded member exists.
 *     NOTE: the schema has no recruiterId on Job/Application, so
 *     "assigned recruiter" = Job.createdById + Application.createdById
 *     (both the recruiter) plus the recruiter's org membership.
 *   - 6 invented demo CandidateProfiles (@hireflow.test) + 1 Application
 *     each on that job, status APPLIED, source "demo-seed".
 * Re-running updates those same rows in place and resets those 6
 * applications to APPLIED (undoing demo shortlist/reject moves on them
 * only). It never touches other jobs, candidates, or applications, and it
 * does not create users/passwords — that is prisma/seed.ts's job.
 *
 * Expected deterministic (rule) scores, no Gemini key needed:
 *   Nadia 94 > Arif 83 > Tanvir 69 > Sharmin 47 > Rakib 27 > Farhana 4
 * (70 required / 20 preferred / 10 experience+profile; see scoring.ts.
 * With GEMINI_API_KEY set on the backend the final score blends
 * 40% rule + 60% AI, so exact numbers can shift; breakdown.ruleScore
 * still equals the values above.)
 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
// In-repo layout (demo-seed branch): script lives in <backend>/demo-seed/.
// Sibling layout (local tooling): script lives next to HireFlow-Backend/.
const inRepoDir = resolve(join(scriptDir, ".."));
const backendDir = resolve(
  process.env.HIRE_FLOW_BACKEND_DIR ??
    (existsSync(join(inRepoDir, "package.json")) &&
    existsSync(join(inRepoDir, "prisma", "schema.prisma"))
      ? inRepoDir
      : join(scriptDir, "..", "HireFlow-Backend")),
);

const ORG_SLUG = "hireflow-demo"; // from prisma/seed.ts
const RECRUITER_EMAIL = "recruiter@hireflow.test";
const HIRING_MANAGER_EMAIL = "hiringmanager@hireflow.test";

const JOB = {
  title: "Backend Developer (Node.js)",
  slug: "backend-developer-nodejs-demo",
  jobCode: "DEMO-BE-NODE-001",
  description:
    "Demo role: build and maintain REST APIs for a recruitment platform. " +
    "You will own Node.js services backed by PostgreSQL, write TypeScript, " +
    "and ship with Docker. (Invented demo job — not a real vacancy.)",
  responsibilities:
    "Design REST API endpoints; model data in PostgreSQL; write tests; " +
    "review pull requests; deploy services with Docker.",
  requirements:
    "Node.js, TypeScript, PostgreSQL, REST API design and Docker are " +
    "required. Minimum 2 years of backend experience.",
  qualifications: "Bachelor's degree or equivalent practical experience.",
  requiredSkills: ["Node.js", "TypeScript", "PostgreSQL", "REST API", "Docker"],
  preferredSkills: ["Redis", "Prisma", "AWS", "GraphQL"],
  employmentType: "FULL_TIME",
  workplaceType: "HYBRID",
  experienceLevel: "MID",
  experienceMin: 2,
  experienceMax: 5,
  educationLevel: "Bachelor's degree or equivalent experience",
  vacancies: 1,
  country: "Bangladesh",
  city: "Dhaka",
  salaryMin: 60000,
  salaryMax: 90000,
  salaryCurrency: "BDT",
  salaryPeriod: "MONTH",
  isSalaryDisclosed: false,
};

/** Invented demo people only — @hireflow.test, example.test links. */
const CANDIDATES = [
  {
    fullName: "Nadia Rahman (Demo)",
    email: "demo.nadia@hireflow.test",
    headline: "Senior Backend Developer — Node.js, PostgreSQL, AWS",
    summary:
      "Five years building Node.js and TypeScript REST APIs on PostgreSQL, " +
      "with Redis caching, Prisma data access, Docker deployments and AWS hosting.",
    location: "Dhaka, Bangladesh",
    skills: ["Node.js", "TypeScript", "PostgreSQL", "REST API", "Docker", "Redis", "Prisma", "AWS", "Express", "Jest"],
    experienceYears: 5,
    linkedinUrl: "https://example.test/in/demo-nadia",
    portfolioUrl: "https://example.test/demo-nadia",
    expectedRuleScore: 94,
    tier: "strong",
  },
  {
    fullName: "Arif Chowdhury (Demo)",
    email: "demo.arif@hireflow.test",
    headline: "Backend Developer — Node.js and TypeScript",
    summary:
      "Four years of Node.js services with TypeScript, PostgreSQL and Docker; " +
      "REST APIs in production and Redis for caching.",
    location: "Chattogram, Bangladesh",
    skills: ["Node.js", "TypeScript", "PostgreSQL", "REST API", "Docker", "Redis", "Express"],
    experienceYears: 4,
    linkedinUrl: "https://example.test/in/demo-arif",
    portfolioUrl: null,
    expectedRuleScore: 83,
    tier: "strong",
  },
  {
    fullName: "Tanvir Hasan (Demo)",
    email: "demo.tanvir@hireflow.test",
    headline: "Backend Developer — Node.js, Prisma",
    summary:
      "Two years building Node.js and TypeScript APIs with PostgreSQL via Prisma. " +
      "No Docker or cloud deployment experience yet.",
    location: "Rangpur, Bangladesh",
    skills: ["Node.js", "TypeScript", "PostgreSQL", "REST API", "Prisma", "Jest"],
    experienceYears: 2,
    linkedinUrl: null,
    portfolioUrl: null,
    expectedRuleScore: 69,
    tier: "partial",
  },
  {
    fullName: "Sharmin Akter (Demo)",
    email: "demo.sharmin@hireflow.test",
    headline: "Junior Backend Developer — Node.js",
    summary:
      "One year of Node.js and Express work with PostgreSQL and MySQL, " +
      "basic Docker use. Still learning TypeScript.",
    location: "Khulna, Bangladesh",
    skills: ["Node.js", "PostgreSQL", "Docker", "Express", "MySQL"],
    experienceYears: 1,
    linkedinUrl: null,
    portfolioUrl: null,
    expectedRuleScore: 47,
    tier: "partial-weak",
  },
  {
    fullName: "Rakibul Islam (Demo)",
    email: "demo.rakib@hireflow.test",
    headline: "Frontend Developer — React and TypeScript",
    summary:
      "Three years of React and TypeScript frontend work, HTML and CSS, " +
      "consuming GraphQL APIs. Little backend or database experience.",
    location: "Dhaka, Bangladesh",
    skills: ["React", "TypeScript", "HTML", "CSS", "GraphQL"],
    experienceYears: 3,
    linkedinUrl: null,
    portfolioUrl: "https://example.test/demo-rakib",
    expectedRuleScore: 27,
    tier: "weak (different stack)",
  },
  {
    fullName: "Farhana Islam (Demo)",
    email: "demo.farhana@hireflow.test",
    headline: "Junior Web Developer — Python and Django",
    summary:
      "One year of Python and Django sites with MySQL. No Node.js, " +
      "TypeScript, PostgreSQL or Docker experience yet.",
    location: null,
    skills: ["Python", "Django", "MySQL", "HTML"],
    experienceYears: 1,
    linkedinUrl: null,
    portfolioUrl: null,
    expectedRuleScore: 4,
    tier: "weak (different stack)",
  },
];

function printPlan() {
  console.log("HireFlow demo seed plan (no database touched):");
  console.log(`  backend dir : ${backendDir}`);
  console.log(`  org slug    : ${ORG_SLUG} (must already exist via prisma/seed.ts)`);
  console.log(`  job         : ${JOB.title} [${JOB.jobCode}] PUBLISHED`);
  console.log(`  required    : ${JOB.requiredSkills.join(", ")}`);
  console.log(`  preferred   : ${JOB.preferredSkills.join(", ")}`);
  console.log(`  createdBy   : ${RECRUITER_EMAIL} (assigned recruiter)`);
  for (const c of CANDIDATES) {
    console.log(
      `  candidate   : ${c.fullName} <${c.email}> ${c.tier}, ` +
        `${c.experienceYears}y, expected rule score ${c.expectedRuleScore}`,
    );
  }
}

function databaseUrlFromBackendEnvFile() {
  const envPath = join(backendDir, ".env");
  if (!existsSync(envPath)) return undefined;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/);
    if (match) return match[1].replace(/^["']|["']$/g, "");
  }
  return undefined;
}

async function loadPrismaClient(databaseUrl) {
  // The generated client lives in the backend (schema.prisma:
  // output = "../src/generated/prisma") and @prisma/adapter-pg is a backend
  // dependency, so resolve both from the backend, not from this folder.
  const clientEntry = join(backendDir, "src", "generated", "prisma", "client.js");
  if (!existsSync(clientEntry)) {
    throw new Error(
      "Generated Prisma client not found. Run `npm run prisma:generate` " +
        "in HireFlow-Backend first.",
    );
  }
  const backendRequire = createRequire(join(backendDir, "package.json"));
  const adapterEntry = backendRequire.resolve("@prisma/adapter-pg");
  const [clientMod, adapterMod] = await Promise.all([
    import(pathToFileURL(clientEntry).href),
    import(pathToFileURL(adapterEntry).href),
  ]);
  const PrismaClient = clientMod.PrismaClient ?? clientMod.default?.PrismaClient;
  const PrismaPg = adapterMod.PrismaPg ?? adapterMod.default?.PrismaPg;
  if (!PrismaClient || !PrismaPg) {
    throw new Error("Could not load PrismaClient / PrismaPg from HireFlow-Backend.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
}

async function main() {
  if (process.argv.includes("--help")) {
    printPlan();
    console.log("\nUsage: DATABASE_URL=... node seed-demo-data.mjs [--dry-run]");
    return;
  }
  if (process.argv.includes("--dry-run")) {
    printPlan();
    console.log("\nDry run only — nothing written.");
    return;
  }
  if (process.env.DEMO_SEED === "0") {
    console.log("DEMO_SEED=0 — demo seed skipped.");
    return;
  }

  const databaseUrl = process.env.DATABASE_URL ?? databaseUrlFromBackendEnvFile();
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set (and not found in HireFlow-Backend/.env). " +
        "Export it in the environment; do not hardcode it in this script.",
    );
  }

  const prisma = await loadPrismaClient(databaseUrl);
  try {
    const result = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.findUnique({ where: { slug: ORG_SLUG } });
      if (!org || org.status === "DELETED") {
        throw new Error(
          `Organization "${ORG_SLUG}" not found. Run \`npm run prisma:seed\` ` +
            "in HireFlow-Backend first (it creates the HireFlow Demo org).",
        );
      }

      const recruiter = await tx.user.findUnique({ where: { email: RECRUITER_EMAIL } });
      if (!recruiter) {
        throw new Error(
          `${RECRUITER_EMAIL} not found. Run \`npm run prisma:seed\` first.`,
        );
      }
      const recruiterMembership = await tx.organizationMember.findUnique({
        where: { organizationId_userId: { organizationId: org.id, userId: recruiter.id } },
      });
      if (!recruiterMembership) {
        throw new Error(
          `${RECRUITER_EMAIL} is not a member of ${org.name}; re-run prisma/seed.ts.`,
        );
      }

      const hiringManager = await tx.user.findUnique({
        where: { email: HIRING_MANAGER_EMAIL },
      });
      const hiringManagerIsMember =
        hiringManager &&
        (await tx.organizationMember.findUnique({
          where: {
            organizationId_userId: { organizationId: org.id, userId: hiringManager.id },
          },
        }));
      const hiringManagerId = hiringManagerIsMember ? hiringManager.id : null;

      const now = new Date();
      const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      const jobData = {
        ...JOB,
        organizationId: org.id,
        createdById: recruiter.id,
        hiringManagerId,
        departmentId: null,
        status: "PUBLISHED",
        publishedAt: now,
        applicationDeadline: in30Days,
        expiresAt: in30Days,
        closedAt: null,
        deletedAt: null,
      };

      // jobCode is globally unique; slug is unique per organization.
      const existingJob = await tx.job.findFirst({
        where: { OR: [{ jobCode: JOB.jobCode }, { organizationId: org.id, slug: JOB.slug }] },
      });
      if (existingJob && existingJob.organizationId !== org.id) {
        throw new Error(
          `Job code ${JOB.jobCode} already exists in another organization; refusing to move it.`,
        );
      }
      const job = existingJob
        ? await tx.job.update({ where: { id: existingJob.id }, data: jobData })
        : await tx.job.create({ data: jobData });
      if (!existingJob || existingJob.status !== "PUBLISHED") {
        await tx.jobStatusHistory.create({
          data: {
            organizationId: org.id,
            jobId: job.id,
            previousStatus: existingJob?.status ?? "DRAFT",
            newStatus: "PUBLISHED",
            changedById: recruiter.id,
            reason: "Demo seed: published AI-shortlist demo job",
          },
        });
      }

      const applications = [];
      for (const candidate of CANDIDATES) {
        const { expectedRuleScore: _expected, tier: _tier, ...profile } = candidate;
        // CandidateProfile is global (unique email); org membership is the
        // OrganizationCandidate link (20261226000000_candidate_global_profiles).
        const candidateRow = await tx.candidateProfile.upsert({
          where: { email: profile.email },
          update: { ...profile, status: "ACTIVE", deletedAt: null },
          create: { ...profile, status: "ACTIVE" },
        });
        await tx.organizationCandidate.upsert({
          where: {
            organizationId_candidateId: {
              organizationId: org.id,
              candidateId: candidateRow.id,
            },
          },
          update: { status: "ACTIVE", deletedAt: null },
          create: {
            organizationId: org.id,
            candidateId: candidateRow.id,
            status: "ACTIVE",
            createdById: recruiter.id,
          },
        });

        const existingApplication = await tx.application.findUnique({
          where: {
            organizationId_jobId_candidateId: {
              organizationId: org.id,
              jobId: job.id,
              candidateId: candidateRow.id,
            },
          },
        });
        const applicationData = {
          status: "APPLIED",
          source: "demo-seed",
          coverLetter:
            `Demo application from ${candidate.fullName}. Invented profile ` +
            "for the AI-shortlisting demo; not a real applicant.",
          notes: `Demo seed candidate (${candidate.tier}); expected rule score ${candidate.expectedRuleScore}.`,
          tags: ["demo", "ai-shortlist-demo"],
          screeningVerdict: null,
          screeningRating: null,
          rejectionReason: null,
          rejectionNote: null,
          hiredAt: null,
          rejectedAt: null,
          withdrawnAt: null,
          deletedAt: null,
          createdById: recruiter.id,
        };
        const application = existingApplication
          ? await tx.application.update({
              where: { id: existingApplication.id },
              data: applicationData,
            })
          : await tx.application.create({
              data: {
                ...applicationData,
                organizationId: org.id,
                jobId: job.id,
                candidateId: candidateRow.id,
              },
            });
        if (!existingApplication || existingApplication.status !== "APPLIED") {
          await tx.applicationStatusHistory.create({
            data: {
              organizationId: org.id,
              applicationId: application.id,
              fromStatus: existingApplication?.status ?? null,
              toStatus: "APPLIED",
              changedById: recruiter.id,
              note: "Demo seed application",
            },
          });
        }
        applications.push({
          email: candidate.email,
          candidateId: candidateRow.id,
          applicationId: application.id,
          expectedRuleScore: candidate.expectedRuleScore,
        });
      }

      return { org, job, hiringManagerId, applications };
    }, { maxWait: 10_000, timeout: 30_000 });

    console.log("Demo data ready (idempotent — safe to re-run):");
    console.log(`  organization : ${result.org.name} (${result.org.id})`);
    console.log(
      `  job          : ${result.job.title} [${result.job.jobCode}] ` +
        `${result.job.status} (${result.job.id})`,
    );
    console.log(`  recruiter    : ${RECRUITER_EMAIL} (job + application creator)`);
    console.log(
      `  hiring mgr   : ${result.hiringManagerId ? HIRING_MANAGER_EMAIL : "not assigned (seeded member missing)"}`,
    );
    for (const a of result.applications) {
      console.log(`  application  : ${a.email} -> ${a.applicationId} (expected rule score ${a.expectedRuleScore})`);
    }
    console.log("\nVerify next (IDs are not secrets):");
    console.log(`  ORGANIZATION_ID=${result.org.id} JOB_ID=${result.job.id} \\`);
    console.log("    node demo-seed/verify-demo.mjs");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(`Demo seed failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
