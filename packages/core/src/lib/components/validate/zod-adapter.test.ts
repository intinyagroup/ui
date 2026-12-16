import { describe, expect, it } from "vitest";
import { z as z3 } from "zod-v3";
import { z as z4 } from "zod";
import { createZodValidator, zodRules } from "./zod-adapter.js";

describe.each([
  { name: "Zod 3", z: z3 },
  { name: "Zod 4", z: z4 },
])("$name adapter", ({ z }) => {
  it("validates fields and objects while preserving error messages", () => {
    const name = z.string().min(2, "Too short");
    const schema = z.object({ name });
    const rules = zodRules(name);
    const validator = createZodValidator(schema);
    expect(rules[0].validate("A")).toBe("Too short");
    expect(rules[0].validate("Anna")).toBeNull();
    expect(validator.validate({ name: "A" })).toEqual({
      valid: false,
      errors: { name: "Too short" },
    });
    expect(validator.validate({ name: "Anna" })).toEqual({
      valid: true,
      errors: {},
    });
    expect(validator.validateField("name", "A")).toBe("Too short");
  });
});
