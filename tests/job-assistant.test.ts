import { describe, expect, it } from "vitest";
import { reviewJob, type JobDraft } from "@/lib/job-assistant";

const base: JobDraft = {
  title: "Frontend Engineer",
  description: "",
  requiredSkills: [],
  niceToHaveSkills: [],
  minExperienceYears: 0,
};
const review = (patch: Partial<JobDraft>) => reviewJob({ ...base, ...patch });

const LONG = `${"We build a product used by small teams every day, and you will own features end to end. ".repeat(3)}`;

describe("skill suggestions", () => {
  it("offers skills the description names and the lists lack", () => {
    const result = review({
      description: `${LONG}\nYou will work in React and TypeScript with a PostgreSQL database.`,
      requiredSkills: ["React"],
    });
    expect(result.suggestions.map((item) => item.skill)).toEqual(["PostgreSQL", "TypeScript"]);
  });

  it("treats spellings of a listed skill as already added", () => {
    const result = review({
      description: "We use ReactJS and Node.",
      requiredSkills: ["react"],
      niceToHaveSkills: ["NodeJS"],
    });
    expect(result.suggestions).toEqual([]);
  });

  it("prefers the longer name and ignores part words", () => {
    const names = review({
      description: "Build React Native apps. We like Javascripty people.",
    }).suggestions.map((item) => item.skill);
    expect(names).toContain("React Native");
    expect(names).not.toContain("React");
    expect(names).not.toContain("JavaScript");
  });

  it("does not mistake ordinary words for skills", () => {
    expect(
      review({ description: "Go beyond the brief. Excel in a fast, swift team." }).suggestions,
    ).toEqual([]);
  });
});

describe("wording", () => {
  it.each([
    ["We want a young, energetic rockstar", 2],
    ["The ideal candidate is a native speaker. He will lead the guys.", 3],
    ["A culture fit matters. Must be able to lift 20 kg.", 2],
  ])("finds the phrases in %j", (description, count) => {
    expect(review({ description }).wording.length).toBe(count);
  });

  it("explains each finding and shows where it was found", () => {
    const [finding] = review({
      description: "Join our team of ninjas building great things.",
    }).wording;
    expect(finding?.found).toBe("ninjas");
    expect(finding?.context).toContain("team of ninjas");
    expect(finding?.instead.length).toBeGreaterThan(0);
  });

  it("leaves neutral text alone", () => {
    expect(review({ description: LONG }).wording).toEqual([]);
  });
});

describe("notes", () => {
  const ids = (patch: Partial<JobDraft>) => review(patch).notes.map((note) => note.id);

  it("flags a short description", () => {
    expect(ids({ description: "Build things." })).toContain("short");
    expect(ids({ description: "" })).not.toContain("short");
  });

  it("flags many required skills and very high minimums", () => {
    const many = Array.from({ length: 11 }, (_, index) => `Skill ${index}`);
    expect(ids({ requiredSkills: many })).toContain("many");
    expect(ids({ minExperienceYears: 9 })).toContain("senior");
    expect(ids({ minExperienceYears: 3 })).not.toContain("senior");
  });

  it("names required skills the description never mentions", () => {
    const result = review({ description: LONG, requiredSkills: ["Docker", "Kubernetes"] });
    expect(result.notes.find((note) => note.id === "unmentioned")?.message).toContain("Docker");
  });

  it("notices a different number of years in the text", () => {
    expect(review({ description: "You have 5+ years of experience." }).yearsInText).toBe(5);
    expect(
      review({ description: "You have 5+ years of experience.", minExperienceYears: 5 })
        .yearsInText,
    ).toBeNull();
  });
});
