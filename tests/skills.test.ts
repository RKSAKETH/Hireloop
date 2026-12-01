import { describe, expect, it } from "vitest";
import {
  matchSkills,
  normalizeSkill,
  parseSkillInput,
  skillKey,
  skillWarning,
  uniqueSkills,
} from "@/lib/skills";

describe("normalizeSkill", () => {
  it.each([
    ["js", "javascript"],
    ["Node", "node.js"],
    ["NodeJS", "node.js"],
    ["node.js", "node.js"],
    ["postgres", "postgresql"],
    ["k8s", "kubernetes"],
    ["reactjs", "react"],
    ["React.js", "react"],
    ["  TypeScript  ", "typescript"],
    ["CI/CD", "ci/cd"],
    ["TailwindCSS", "tailwind css"],
  ])("maps %s to %s", (input, expected) => {
    expect(normalizeSkill(input)).toBe(expected);
  });

  it("strips punctuation but keeps c++, c# and .net distinct", () => {
    expect(normalizeSkill("(React),")).toBe("react");
    expect(normalizeSkill("C++")).toBe("c++");
    expect(normalizeSkill("C#")).toBe("c#");
    expect(normalizeSkill(".NET")).toBe(".net");
    expect(new Set(["c", "c++", "c#"].map(skillKey)).size).toBe(3);
    expect(skillKey(".net")).not.toBe(skillKey("net"));
  });

  it("returns an empty string for punctuation only", () => {
    expect(normalizeSkill(" --- ")).toBe("");
  });
});

describe("uniqueSkills", () => {
  it("drops blanks and duplicate spellings, keeping the first", () => {
    expect(uniqueSkills(["Node", "", "nodejs", " React ", "react.js"])).toEqual(["Node", "React"]);
  });
});

describe("matchSkills", () => {
  it("does not match skills that only share letters", () => {
    expect(matchSkills(["Java"], ["JavaScript"])).toEqual({ matched: [], missing: ["Java"] });
  });
});

describe("typed skill lists", () => {
  it.each([
    "React; Node; SQL",
    "React | Node | SQL",
    "React\nNode\r\nSQL",
    "React\tNode\tSQL",
    "1. React\n2) Node\n3. SQL",
    "• React • Node • SQL",
    "- React\n* Node,,, SQL,",
  ])("reads %j as three skills", (text) => {
    expect(parseSkillInput(text)).toEqual(["React", "Node", "SQL"]);
  });

  it("keeps names containing spaces, slashes, dots and symbols", () => {
    const names = ["Machine Learning", "CI/CD", ".NET", "Node.js", "C++", "C#"];
    expect(parseSkillInput(names.join(", "))).toEqual(names);
  });

  it("does not split a list written inside brackets", () => {
    expect(parseSkillInput("Python, AI Assistants (GitHub Copilot, Claude), SQL")).toEqual([
      "Python",
      "AI Assistants (GitHub Copilot, Claude)",
      "SQL",
    ]);
  });

  it("still splits when a bracket never closes", () => {
    expect(parseSkillInput("React (hooks, Node\nSQL")).toEqual(["React (hooks", "Node", "SQL"]);
  });

  it("drops joining words and closing full stops", () => {
    expect(parseSkillInput("Swift, or Kotlin, and SQL, .NET, Coordination.")).toEqual([
      "Swift",
      "Kotlin",
      "SQL",
      ".NET",
      "Coordination",
    ]);
  });

  it("warns about leftover sentence words", () => {
    expect(skillWarning("Kotlin works")).not.toBeNull();
  });

  it("drops entries without any letters or digits", () => {
    expect(parseSkillInput("!!! ???, React")).toEqual(["React"]);
    expect(parseSkillInput("!!! ???")).toEqual([]);
  });

  it.each([
    "3+ years of React",
    "Python (advanced)",
    "React and Node.js",
    "React/Redux",
    "building good web applications",
    "x".repeat(51),
  ])("warns about %j", (skill) => {
    expect(skillWarning(skill)).not.toBeNull();
  });

  it.each(["React", "CI/CD", "UI/UX", "Amazon Web Services", "Node.js"])("accepts %j", (skill) => {
    expect(skillWarning(skill)).toBeNull();
  });
});
