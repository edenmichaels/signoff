import { describe, expect, it } from "vitest";
import { approveSchema, changesSchema } from "@/lib/approval/schema";

describe("approving", () => {
  it("needs a typed full name and the tick box", () => {
    expect(approveSchema.safeParse({ name: "Sam Lee", agree: "on" }).success).toBe(true);
    expect(approveSchema.safeParse({ name: "Sam Lee" }).success).toBe(false);
    expect(approveSchema.safeParse({ name: " ", agree: "on" }).success).toBe(false);
    expect(approveSchema.safeParse({ name: "S", agree: "on" }).success).toBe(false);
  });
  it("trims the name", () => {
    const r = approveSchema.parse({ name: "  Sam Lee  ", agree: "on" });
    expect(r.name).toBe("Sam Lee");
  });
});

describe("asking for changes", () => {
  it("needs at least one comment", () => {
    expect(changesSchema.safeParse({ comments: [] }).success).toBe(false);
    expect(changesSchema.safeParse({ comments: [{ text: "  " }] }).success).toBe(false);
    expect(changesSchema.safeParse({ comments: [{ text: "Make the logo bigger" }] }).success).toBe(true);
  });
  it("accepts pins only inside the picture", () => {
    expect(changesSchema.safeParse({ comments: [{ text: "here", pin: { x: 0.5, y: 0.2 } }] }).success).toBe(true);
    expect(changesSchema.safeParse({ comments: [{ text: "here", pin: { x: 1.2, y: 0.2 } }] }).success).toBe(false);
  });
  it("limits how much can be sent", () => {
    expect(changesSchema.safeParse({ comments: [{ text: "x".repeat(2001) }] }).success).toBe(false);
    expect(changesSchema.safeParse({ comments: Array.from({ length: 21 }, () => ({ text: "x" })) }).success).toBe(false);
  });
});
