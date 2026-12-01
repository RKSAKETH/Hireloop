import { describe, expect, it } from "vitest";
import type { ParsedProfile } from "@/lib/ai/schemas";
import { blindProfile, displayName, isMasked, maskedName } from "@/lib/blind";
import { compareIds } from "@/lib/compare";

const ID = "9188853d-015b-46c9-b5b7-af74fcc8e7b6";

describe("blind review", () => {
  it("hides applicants until they are shortlisted", () => {
    expect(isMasked(true, "SUBMITTED")).toBe(true);
    expect(isMasked(true, "REJECTED")).toBe(true);
    expect(isMasked(true, "WITHDRAWN")).toBe(true);
    expect(isMasked(true, "SHORTLISTED")).toBe(false);
    expect(isMasked(true, "INTERVIEWING")).toBe(false);
    expect(isMasked(true, "OFFERED")).toBe(false);
    expect(isMasked(false, "SUBMITTED")).toBe(false);
  });

  it("uses a stable stand-in that does not contain the name", () => {
    const application = { id: ID, status: "SUBMITTED" } as const;
    expect(maskedName(ID)).toBe("Candidate E7B6");
    expect(displayName(true, application, "Asha Raman")).toBe("Candidate E7B6");
    expect(displayName(false, application, "Asha Raman")).toBe("Asha Raman");
  });

  it("removes everything that identifies the author of a resume", () => {
    const profile: ParsedProfile = {
      isLikelyResume: true,
      suspiciousContent: false,
      fullName: "Asha Raman",
      email: "asha@example.com",
      phone: "+91 98765 43210",
      location: "Chennai",
      headline: "Asha, frontend developer",
      summary: "Asha builds interfaces.",
      totalExperienceYears: 4,
      skills: ["React"],
      experience: [
        {
          title: "Developer",
          company: "Northgate College Labs",
          startDate: "2022",
          endDate: "2026",
          highlights: ["Asha rebuilt checkout. Mail asha@example.com"],
        },
      ],
      education: [
        { degree: "B.Tech", field: "Computing", institution: "Northgate College", year: "2022" },
      ],
      projects: [],
      links: ["https://github.com/asha"],
    };
    const text = JSON.stringify(blindProfile(profile));
    for (const secret of ["Asha", "asha", "Raman", "98765", "Chennai", "Northgate", "2022"]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("React");
    expect(text).toContain("rebuilt checkout");
  });
});

describe("compare selection", () => {
  const other = "4dc011e9-c245-4e88-a529-e2dd6b0f005f";

  it("keeps valid ids once each, at most three", () => {
    expect(compareIds([ID, ID, "nonsense", other])).toEqual([ID, other]);
    expect(compareIds(ID)).toEqual([ID]);
    expect(compareIds(undefined)).toEqual([]);
    const many = Array.from({ length: 5 }, (_, i) => ID.slice(0, -1) + i);
    expect(compareIds(many)).toHaveLength(3);
  });
});
