import { describe, expect, it } from "vitest";
import { applicationScope, pickScope } from "@/lib/scope";

const jobs = [{ id: "job-a" }, { id: "job-b" }];

describe("pickScope", () => {
  it("finds the chosen job among the recruiter's own", () => {
    expect(pickScope(jobs, "job-b")).toEqual({ id: "job-b" });
  });

  it("means all jobs when nothing is chosen", () => {
    expect(pickScope(jobs, undefined)).toBeNull();
    expect(pickScope(jobs, "")).toBeNull();
  });

  it("ignores a job that is not theirs, such as a changed cookie", () => {
    expect(pickScope(jobs, "someone-elses-job")).toBeNull();
  });
});

describe("applicationScope", () => {
  it("always limits to the recruiter's jobs", () => {
    expect(applicationScope("manager-1", null)).toEqual({ job: { managerId: "manager-1" } });
  });

  it("narrows to one job when chosen, without dropping the recruiter limit", () => {
    expect(applicationScope("manager-1", "job-a")).toEqual({
      job: { managerId: "manager-1" },
      jobId: "job-a",
    });
  });
});
