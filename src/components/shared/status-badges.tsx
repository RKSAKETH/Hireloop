import {
  CheckCircle2,
  CircleDashed,
  CircleSlash,
  Clock,
  Loader2,
  MessagesSquare,
  Send,
  Star,
  Trophy,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ApplicationStatus, JobStatus, ProcessingStatus } from "@/generated/prisma/enums";
import {
  APPLICATION_STATUS_LABELS,
  JOB_STATUS_LABELS,
  PROCESSING_STATUS_LABELS,
} from "@/lib/format";
import { cn } from "@/lib/utils";

// Every badge pairs color with an icon and text, so color is never the only signal.

type Style = { icon: LucideIcon; className: string };

const TONES = {
  neutral: "bg-muted text-foreground",
  info: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  accent: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
  good: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  warn: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  bad: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
};

const APPLICATION: Record<ApplicationStatus, Style> = {
  SUBMITTED: { icon: Send, className: TONES.info },
  SHORTLISTED: { icon: Star, className: TONES.accent },
  INTERVIEWING: { icon: MessagesSquare, className: TONES.warn },
  OFFERED: { icon: Trophy, className: TONES.good },
  REJECTED: { icon: XCircle, className: TONES.bad },
  WITHDRAWN: { icon: CircleSlash, className: TONES.neutral },
};

const PROCESSING: Record<ProcessingStatus, Style> = {
  PENDING: { icon: Clock, className: TONES.neutral },
  PROCESSING: { icon: Loader2, className: TONES.info },
  READY: { icon: CheckCircle2, className: TONES.good },
  FAILED: { icon: XCircle, className: TONES.bad },
};

const JOB: Record<JobStatus, Style> = {
  DRAFT: { icon: CircleDashed, className: TONES.neutral },
  OPEN: { icon: CheckCircle2, className: TONES.good },
  CLOSED: { icon: CircleSlash, className: TONES.warn },
};

function StatusBadge({
  style: { icon: Icon, className },
  label,
  spin = false,
}: {
  style: Style;
  label: string;
  spin?: boolean;
}) {
  return (
    <Badge className={cn(className)}>
      <Icon className={cn(spin && "animate-spin")} aria-hidden />
      {label}
    </Badge>
  );
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <StatusBadge style={APPLICATION[status]} label={APPLICATION_STATUS_LABELS[status]} />;
}

export function ProcessingBadge({ status }: { status: ProcessingStatus }) {
  return (
    <StatusBadge
      style={PROCESSING[status]}
      label={PROCESSING_STATUS_LABELS[status]}
      spin={status === "PROCESSING"}
    />
  );
}

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <StatusBadge style={JOB[status]} label={JOB_STATUS_LABELS[status]} />;
}

/** Score bands with a word, not only a color. */
export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <Badge variant="outline">Not scored</Badge>;
  const band =
    score >= 75
      ? { label: "Strong", className: TONES.good }
      : score >= 50
        ? { label: "Moderate", className: TONES.warn }
        : { label: "Low", className: TONES.bad };
  return (
    <Badge className={cn(band.className, "tabular-nums")}>
      {Math.round(score)} · {band.label}
    </Badge>
  );
}
