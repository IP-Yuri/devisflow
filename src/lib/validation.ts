import { z } from "zod";

export const credentialsSchema = z.object({
  email: z.email("Enter a valid email address.").max(200),
  password: z.string().min(8, "Password: at least 8 characters.").max(72),
});

export const itemSchema = z.object({
  title: z.string().trim().min(1, "Write a title.").max(120, "Title: 120 characters maximum."),
  amount: z.coerce.number().min(0, "Amount cannot be negative.").max(1_000_000, "Amount too large."),
});

export const studioSettingsSchema = z.object({
  studioName: z.string().trim().min(1).max(120),
  email: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(300),
  ice: z.string().trim().max(40),
  ifNumber: z.string().trim().max(40),
  rc: z.string().trim().max(40),
  patente: z.string().trim().max(40),
  currency: z.enum(["MAD", "EUR", "USD"]),
  defaultLocale: z.enum(["fr", "en"]),
  tvaRatePercent: z.coerce.number().min(0).max(50),
  greenMarginThreshold: z.coerce.number().min(1).max(99),
  amberMarginThreshold: z.coerce.number().min(0).max(98),
  invoicePrefix: z.string().trim().min(1).max(16),
  bankInstructions: z.string().trim().max(500),
});

export const clientSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required.").max(120),
  contactName: z.string().trim().min(1, "Contact name is required.").max(120),
  email: z.string().trim().max(200),
  phone: z.string().trim().max(40),
  preferredLocale: z.enum(["fr", "en"]),
  address: z.string().trim().max(300),
  ice: z.string().trim().max(40),
  ifNumber: z.string().trim().max(40),
  rc: z.string().trim().max(40),
  notes: z.string().trim().max(500),
});

export const costSchema = z.object({
  category: z.enum(["subcontractor", "supplier", "ads", "software", "extra_scope", "other"]),
  description: z.string().trim().min(1, "Description is required.").max(160),
  amountHt: z.coerce.number().positive("Amount must be greater than 0.").max(10_000_000),
  date: z.string().min(8).max(10),
  note: z.string().trim().max(300),
});

export const changeOrderSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120),
  description: z.string().trim().max(400),
  priceHt: z.coerce.number().positive("Price must be greater than 0.").max(10_000_000),
  linkedCostHt: z.coerce.number().min(0).max(10_000_000),
  date: z.string().min(8).max(10),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form.";
}
