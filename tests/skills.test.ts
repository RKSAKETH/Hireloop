import { describe, expect, it } from "vitest";
import { matchSkills, normalizeSkill, skillKey, uniqueSkills } from "@/lib/skills";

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
