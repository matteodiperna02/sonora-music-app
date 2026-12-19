import { clamp, cn, formatDuration } from "@/lib/utils";

describe("formatDuration", () => {
  it("formats zero and invalid values as 0:00", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(NaN)).toBe("0:00");
  });

  it("pads seconds to two digits", () => {
    expect(formatDuration(61_000)).toBe("1:01");
    expect(formatDuration(9_000)).toBe("0:09");
  });

  it("truncates partial seconds", () => {
    expect(formatDuration(59_999)).toBe("0:59");
  });

  it("keeps counting minutes past one hour", () => {
    expect(formatDuration(3_725_000)).toBe("62:05");
  });
});

describe("clamp", () => {
  it("returns the value when inside the range", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it("clamps to the bounds", () => {
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe("cn", () => {
  it("joins truthy class names and skips falsy ones", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });
});
