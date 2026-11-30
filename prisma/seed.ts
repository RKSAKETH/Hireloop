/**
 * Demo data.
 *
 *   npm run db:seed -- --manager you@example.com   add demo jobs to your manager account
 *   npm run db:seed -- --demo-accounts             create a demo manager and candidate,
 *                                                  with demo jobs (password sign-in needs
 *                                                  NEXT_PUBLIC_ENABLE_EMAIL_AUTH=true)
 *
 * Safe to run more than once.
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "../src/generated/prisma/client";
import type { EmploymentType, Role, WorkMode } from "../src/generated/prisma/enums";
import { databaseConfig } from "../src/lib/database-config";
import { serverEnv } from "../src/lib/env";
import { jobSlug } from "../src/lib/slug";

config({ path: [".env.local", ".env"], quiet: true });

type DemoJob = {
  title: string;
  description: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  requiredSkills: string[];
  niceToHaveSkills: string[];
  minExperienceYears: number;
};

const JOBS: DemoJob[] = [
  {
    title: "Senior Full-Stack Engineer",
    description:
      "Own features end to end across our web product. You will design APIs in Node.js, build React interfaces in TypeScript and model data in PostgreSQL. You will review code, mentor two engineers and help us ship weekly. We value clear writing and careful testing.",
    location: "Bengaluru",
    workMode: "HYBRID",
    employmentType: "FULL_TIME",
    requiredSkills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
    niceToHaveSkills: ["Docker", "AWS", "Next.js"],
    minExperienceYears: 4,
  },
  {
    title: "Product Designer",
    description:
      "Shape how small teams hire. You will run user interviews, prototype flows in Figma, maintain our design system and work closely with engineers to ship accessible interfaces.",
    location: "Hyderabad",
    workMode: "REMOTE",
    employmentType: "FULL_TIME",
    requiredSkills: ["Figma", "User Research", "Prototyping", "Design Systems"],
    niceToHaveSkills: ["Accessibility", "HTML", "CSS"],
    minExperienceYears: 3,
  },
  {
    title: "Data Analyst Intern",
    description:
      "Help the team understand hiring funnels. You will write SQL, build dashboards, check data quality and present findings in plain language. A good fit for students and recent graduates.",
    location: "Pune",
    workMode: "ONSITE",
    employmentType: "INTERNSHIP",
    requiredSkills: ["SQL", "Python", "Excel"],
    niceToHaveSkills: ["Power BI", "Statistics"],
    minExperienceYears: 0,
  },
  {
    title: "DevOps Engineer",
    description:
      "Make deployments boring. You will maintain CI/CD pipelines, run services on Kubernetes, manage cloud infrastructure as code and improve monitoring and incident response.",
    location: "Remote, India",
    workMode: "REMOTE",
    employmentType: "CONTRACT",
    requiredSkills: ["Kubernetes", "Docker", "CI/CD", "AWS"],
    niceToHaveSkills: ["Terraform", "Go", "Prometheus"],
    minExperienceYears: 3,
  },
];

async function main() {
  const { values } = parseArgs({
    options: { manager: { type: "string" }, "demo-accounts": { type: "boolean" } },
    // `prisma db seed` may pass extra arguments.
    strict: false,
  });
  const managerEmail = typeof values.manager === "string" ? values.manager : undefined;
  const demoAccounts = values["demo-accounts"] === true;

  if (!managerEmail && !demoAccounts) {
    console.log(
      "Nothing to do. Use one of:\n" +
        "  npm run db:seed -- --manager you@example.com\n" +
        "  npm run db:seed -- --demo-accounts",
    );
    return;
  }

  const env = serverEnv();
  const prisma = new PrismaClient({
    adapter: new PrismaPg(databaseConfig(env.DATABASE_URL)),
  });

  async function createDemoAccount(
    email: string,
    role: Role,
    details: { fullName: string; companyName?: string; jobTitle?: string; headline?: string },
  ): Promise<string> {
    const existing = await prisma.profile.findUnique({ where: { email } });
    if (existing) {
      console.log(`Account ${email} already exists (password unchanged).`);
      return existing.id;
    }
    const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Random each time and only printed here, so no password lives in the repository.
    const password = randomBytes(12).toString("base64url");
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw new Error(`Could not create ${email}: ${error.message}`);
    await prisma.profile.create({ data: { id: data.user.id, email, role, ...details } });
    console.log(`Created ${role.toLowerCase()} ${email} with password ${password}`);
    return data.user.id;
  }

  try {
    let managerId: string;
    if (demoAccounts) {
      managerId = await createDemoAccount("demo.manager@example.com", "MANAGER", {
        fullName: "Demo Manager",
        companyName: "Northwind Labs",
        jobTitle: "Engineering Lead",
      });
      await createDemoAccount("demo.candidate@example.com", "CANDIDATE", {
        fullName: "Demo Candidate",
        headline: "Full-stack developer",
      });
    } else {
      const manager = await prisma.profile.findUnique({ where: { email: managerEmail } });
      if (manager?.role !== "MANAGER") {
        throw new Error(
          "No hiring manager profile with that email. Sign in, choose Hiring Manager, then run this again.",
        );
      }
      managerId = manager.id;
    }

    // Imported late: these modules read the environment loaded above.
    const { embedText } = await import("../src/lib/ai/embed");
    const { buildJobEmbeddingText } = await import("../src/lib/ai/embedding-text");

    for (const job of JOBS) {
      const found = await prisma.job.findFirst({
        where: { managerId, title: job.title },
        select: { id: true },
      });
      if (found) {
        console.log(`Skipped "${job.title}" (already exists).`);
        continue;
      }
      const created = await prisma.job.create({
        data: { ...job, managerId, slug: jobSlug(job.title), status: "OPEN" },
        select: { id: true },
      });
      try {
        const vector = await embedText(buildJobEmbeddingText(job), "RETRIEVAL_QUERY");
        await prisma.$executeRaw`
          UPDATE jobs SET embedding = ${`[${vector.join(",")}]`}::vector
          WHERE id = ${created.id}::uuid
        `;
        console.log(`Added "${job.title}".`);
      } catch {
        console.log(`Added "${job.title}" without an embedding (it is created on first use).`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seeding failed");
  process.exitCode = 1;
});
