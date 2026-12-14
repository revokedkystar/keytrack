import { describe, expect, it } from "vitest";
import { z } from "zod";
import { GENERIC_ERROR, UserFacingError, toFailure, toFieldErrors } from "@/lib/result";

describe("toFailure", () => {
  it("never leaks raw error messages", () => {
    expect(toFailure(new Error("duplicate key value violates unique constraint"))).toEqual({
      ok: false,
      error: GENERIC_ERROR,
    });
  });

  it("maps known errors to their copy", () => {
    expect(toFailure(new UserFacingError("That entry was already deleted."))).toEqual({
      ok: false,
      error: "That entry was already deleted.",
    });
  });
});

it("keeps the first message per field", () => {
  const schema = z.object({
    title: z.string().min(1, "Add a title."),
    tags: z.array(z.string().max(2, "Too long")),
  });
  const parsed = schema.safeParse({ title: "", tags: ["abc"] });
  expect(parsed.success).toBe(false);
  if (!parsed.success)
    expect(toFieldErrors(parsed.error)).toEqual({ title: "Add a title.", "tags.0": "Too long" });
});
