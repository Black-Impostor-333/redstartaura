import { z } from "zod";
import { INDIAN_STATES, isIndianMobile, normalizeEmail, normalizePhone, PINCODE_FORMAT_MESSAGE, PINCODE_PATTERN } from "@/lib/india";

export const phoneSchema = z
  .string()
  .trim()
  .min(10, "Enter a 10-digit Indian mobile number")
  .max(16)
  .transform(normalizePhone)
  .refine(isIndianMobile, "Enter a valid 10-digit Indian mobile number.");

export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(16)
  .transform((value) => (value ? normalizePhone(value) : ""))
  .refine((value) => value === "" || isIndianMobile(value), "Enter a valid 10-digit Indian mobile number.");

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the full name").max(80),
  phone: phoneSchema,
  email: z.string().trim().email("Enter a valid email").max(120).transform(normalizeEmail),
  line1: z.string().trim().min(4, "Enter the address").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().min(2, "Enter the city").max(60),
  state: z.string().refine((value) => (INDIAN_STATES as readonly string[]).includes(value), "Choose a state"),
  pincode: z.string().regex(PINCODE_PATTERN, PINCODE_FORMAT_MESSAGE),
  country: z.literal("IN"),
});

export const cartItemSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  sizeId: z.string().trim().min(1).max(40),
  qty: z.number().int().min(1, "Quantity must be at least 1").max(5, "Five bottles is the limit per size"),
  premiumBottle: z.boolean().optional().default(false),
});

export const checkoutSchema = z.object({
  items: z.array(cartItemSchema).min(1, "Your bag is empty").max(12),
  address: addressSchema,
  discountCode: z.string().trim().max(40).optional().default(""),
  shippingMode: z.enum(["Express", "Surface"]).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(120).transform(normalizeEmail),
  phone: optionalPhoneSchema.optional().default(""),
  message: z.string().trim().min(10, "Write a short message").max(2000),
  company: z.string().max(80).optional().default(""),
});

export const feedbackSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(120).transform(normalizeEmail),
  phone: optionalPhoneSchema.optional().default(""),
  fragrance: z.string().trim().max(80).optional().default(""),
  orderId: z.string().trim().max(40).optional().default(""),
  message: z.string().trim().min(10, "Write a little about the fragrance").max(2000),
  company: z.string().max(80).optional().default(""),
});

const tenthRating = z
  .number()
  .min(1, "Rate from 1 to 5")
  .max(5, "Rate from 1 to 5")
  .refine((value) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-6, "Use tenths, such as 4.1, 4.2, or 4.5");

export const orderReviewSchema = z.object({
  orderId: z.string().trim().min(6).max(40),
  email: z.string().trim().email("Enter a valid email").max(120).transform(normalizeEmail),
  ratings: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(80),
        rating: tenthRating,
      }),
    )
    .max(12)
    .optional()
    .default([]),
  feedback: z.string().trim().max(2000).optional().default(""),
  recommendations: z.string().trim().max(2000).optional().default(""),
});

export const authSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email("Enter a valid email").max(120).transform(normalizeEmail),
  password: z.string().min(8, "Use at least 8 characters").max(200),
  phone: optionalPhoneSchema.optional().default(""),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: optionalPhoneSchema,
});

export const trackSchema = z
  .object({
    orderId: z.string().trim().min(6).max(40),
    email: z.string().trim().max(120).optional().default(""),
    phone: z.string().trim().max(16).optional().default(""),
  })
  .superRefine((value, ctx) => {
    const email = value.email?.trim() ?? "";
    const phone = value.phone ? normalizePhone(value.phone) : "";
    if (!email && !phone) {
      ctx.addIssue({ code: "custom", message: "Enter the email or phone from the order", path: ["email"] });
    }
    if (email && !z.string().email().safeParse(email).success) {
      ctx.addIssue({ code: "custom", message: "Enter a valid email", path: ["email"] });
    }
    if (phone && !isIndianMobile(phone)) {
      ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number", path: ["phone"] });
    }
  });

const sizeSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: z.string().trim().min(1).max(40),
  volumeMl: z.number().int().min(1).max(200),
  priceInr: z.number().int().min(0).max(100000),
  priceIsPlaceholder: z.boolean(),
  priceNote: z.string().max(240).default(""),
  sku: z.string().trim().min(1).max(40),
  stock: z.number().int().min(0).max(100000),
  active: z.boolean(),
});

export const productSchema = z.object({
  id: z.string().trim().min(1).max(80),
  position: z.number().int().min(0).max(999).optional().default(0),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase slug, with hyphens"),
  name: z.string().trim().min(2).max(80),
  epithet: z.string().trim().min(1).max(40),
  tagline: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(800),
  story: z.string().trim().max(800).default(""),
  families: z.array(z.string().trim().min(2).max(32)).min(1).max(8),
  notes: z.object({
    top: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
    heart: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
    base: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
  }),
  sizes: z.array(sizeSchema).min(1).max(4),
  active: z.boolean(),
  safetyChecked: z.boolean(),
  comingSoon: z.boolean().optional().default(false),
  image: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value.startsWith("/") || value.startsWith("https://") || value.startsWith("http://"), "Use an uploaded image or a URL"),
  imageAlt: z.string().trim().min(4).max(180),
  accent: z.string().trim().max(20).default("#0B1424"),
  ingredients: z.string().trim().min(4).max(600),
  safety: z.string().trim().min(4).max(800),
});

export const inventoryItemSchema = z.object({
  id: z.string().trim().min(1).max(80),
  name: z.string().trim().min(2).max(80),
  sku: z.string().trim().min(1).max(40),
  kind: z.enum(["packaging", "component", "other"]),
  quantity: z.number().int().min(0).max(1000000),
  reorderAt: z.number().int().min(0).max(1000000),
  unit: z.string().trim().min(1).max(24),
  note: z.string().max(200).default(""),
});

export const discountSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .transform((value) => value.toUpperCase()),
  type: z.enum(["percent", "flat"]),
  value: z.number().int().min(1).max(10000),
  active: z.boolean(),
  minSubtotal: z.number().int().min(0).max(100000),
  label: z.string().trim().min(2).max(120),
});

export const contentSchema = z.object({
  heroLine: z.string().trim().min(4).max(120),
  tagline: z.string().trim().min(2).max(60),
  cta: z.string().trim().min(2).max(40),
  announcement: z.string().trim().min(2).max(140),
  storyTitle: z.string().trim().min(2).max(80),
  storyTeaser: z.string().trim().min(10).max(400),
});

export const fulfilmentSchema = z.object({
  id: z.string().trim().min(6).max(40),
  fulfilmentStatus: z.enum(["processing", "dispatched", "delivered", "cancelled"]),
  action: z.enum(["status", "book", "notify"]).optional(),
});

export function fieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}
