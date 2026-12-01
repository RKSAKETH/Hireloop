import { describe, expect, it } from "vitest";
import { findEvidence, linesMentioning, skillMatcher, toLines } from "@/lib/evidence";

const RESUME = `Avery Quill
Senior Full-Stack Engineer
SKILLS
TypeScript, JavaScript, React, Next.js, Node.js, C++, Go
- Led a React rebuild of checkout, with NextJS and server rendering.
- Wrote JavaScript tooling and went to the gym.
Plays a lot of C# and Golang on weekends.
Used Postgres and REST APIs; I like to go fast.`;

const lines = toLines(RESUME);
const at = (skill: string) => linesMentioning(skill, lines);

describe("toLines", () => {
  it("numbers non-empty lines from one", () => {
    expect(toLines("a\n\n  b  \r\nc")).toEqual([
      { n: 1, text: "a" },
      { n: 2, text: "b" },
      { n: 3, text: "c" },
    ]);
  });

  it("breaks very long lines at sentence ends", () => {
    const long = `${"Word ".repeat(40).trim()}. ${"More ".repeat(40).trim()}.`;
    expect(toLines(long).length).toBeGreaterThan(1);
  });
});

describe("skill matching", () => {
  it("finds a skill by its name or any alias", () => {
    expect(at("Next.js")).toEqual([4, 5]);
    expect(at("react")).toEqual([4, 5]);
    expect(at("Node")).toEqual([4]);
    expect(at("Postgres")).toEqual([8]);
    expect(at("PostgreSQL")).toEqual([8]);
    expect(at("REST")).toEqual([8]);
  });

  it("does not match part of a longer word", () => {
    expect(at("Java")).toEqual([]);
    expect(at("Script")).toEqual([]);
  });

  it("keeps C, C++ and C# apart", () => {
    expect(at("C++")).toEqual([4]);
    expect(at("C#")).toEqual([7]);
    expect(at("C")).toEqual([]);
  });

  it("matches very short names only with their own capital letter", () => {
    expect(at("Go")).toEqual([4, 7]);
    expect(at("Golang")).toEqual([7]);
  });

  it("builds a reusable test", () => {
    const mentionsReact = skillMatcher("React");
    expect(mentionsReact("Built React apps")).toBe(true);
    expect(mentionsReact("Reacted quickly")).toBe(false);
  });
});

describe("findEvidence", () => {
  it("compares the analysis with the text", () => {
    const result = findEvidence(
      [
        { skill: "React", matched: true },
        { skill: "Kubernetes", matched: true },
        { skill: "Postgres", matched: false },
        { skill: "Rust", matched: false },
      ],
      lines,
    );
    expect(result.map((item) => item.status)).toEqual([
      "found",
      "unverified",
      "mentioned",
      "absent",
    ]);
    expect(result[0]?.lines).toEqual([4, 5]);
  });

  it("marks listed skills as unverified when there is no text at all", () => {
    expect(findEvidence([{ skill: "React", matched: true }], [])[0]?.status).toBe("unverified");
  });
});
