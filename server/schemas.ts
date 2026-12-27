import { z } from "zod";
import { HEATS, UNITS } from "../shared/pantry";

export const unitSchema = z.enum(UNITS);
export const idSchema = z.uuid();
const name = z.string().trim().min(1, "Enter a name").max(100);
const isoDate = z.iso.date();

export const pantryAddSchema = z.object({
  name,
  quantity: z.number().positive("Enter an amount above 0").max(1_000_000),
  unit: unitSchema,
  expiresOn: isoDate.nullable().default(null),
});

export const pantryEditSchema = z
  .object({
    name,
    quantity: z.number().min(0).max(1_000_000),
    unit: unitSchema,
    expiresOn: isoDate.nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to change");

export const ingredientSchema = z.object({
  name,
  quantity: z.number().positive().max(1_000_000),
  unit: unitSchema,
});

export const servingsSchema = z.number().int().min(1).max(100);

/** docs/framing.md → "Recipe steps" (check 11). Every field is required; null means "not set". */
export const stepSchema = z
  .object({
    text: z.string().trim().min(1).max(2000),
    heat: z.enum(HEATS).nullable(),
    ovenTempC: z.number().int().min(50).max(300).nullable(),
    minutes: z.number().int().min(0).max(600).nullable(),
  })
  .refine((s) => s.heat === null || s.ovenTempC === null, {
    message: "A step can't have both stovetop heat and an oven temperature",
    path: ["ovenTempC"],
  });

export const recipeSchema = z.object({
  title: z.string().trim().min(1).max(200),
  servings: servingsSchema,
  ingredients: z.array(ingredientSchema).min(1).max(100),
  steps: z.array(stepSchema).min(1).max(100),
});

export const cookSchema = z.union([
  z.object({ recipeId: idSchema, servings: servingsSchema.optional() }),
  z.object({ recipe: recipeSchema, servings: servingsSchema.optional() }),
]);

export const usernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_]{3,20}$/, "Username must be 3–20 letters, numbers or _");

export const signupSchema = z.object({
  username: usernameSchema,
  email: z.email("Enter a valid email").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username").max(320),
  password: z.string().min(1, "Enter your password").max(72),
});
