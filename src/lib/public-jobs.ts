import "server-only";

import { cache } from "react";
import { publicJobSelect } from "@/lib/dto";
import { prisma } from "@/lib/prisma";

/** Only OPEN jobs are public. Drafts and closed jobs look like they do not exist. */
export const getOpenJob = cache((slug: string) =>
  prisma.job.findFirst({ where: { slug, status: "OPEN" }, select: publicJobSelect }),
);
