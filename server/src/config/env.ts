import "dotenv/config";
import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" ? undefined : value;

const optionalText = z.preprocess(emptyToUndefined, z.string().optional());

const optionalEmail = z.preprocess(emptyToUndefined, z.email().optional());

const optionalName = z.preprocess(
  emptyToUndefined,
  z.string().min(2).optional(),
);

const optionalSecret = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional(),
);

const optionalBootstrapPassword = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .min(12)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72)
    .optional(),
);

const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    PORT: z.coerce.number().int().positive().default(4000),

    CLIENT_ORIGIN: z
      .string()
      .url()
      .default("http://localhost:3000")
      .transform((value) => new URL(value).origin),

    MONGODB_URI: z
      .string()
      .min(1)
      .default("mongodb://127.0.0.1:27017/workforce_management"),

    UPLOAD_DIRECTORY: z.string().min(1).default("private_uploads"),

    CLOUDINARY_CLOUD_NAME: optionalText,
    CLOUDINARY_API_KEY: optionalText,
    CLOUDINARY_API_SECRET: optionalSecret,

    ATTENDANCE_TIMEZONE: z
      .string()
      .default("UTC")
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }, "Use a valid IANA time zone."),

    ATTENDANCE_SHIFT_START: clockTime.default("09:00"),
    ATTENDANCE_SHIFT_END: clockTime.default("17:00"),

    ATTENDANCE_GRACE_MINUTES: z.coerce
      .number()
      .int()
      .min(0)
      .max(180)
      .default(10),

    ATTENDANCE_HALF_DAY_MINUTES: z.coerce
      .number()
      .int()
      .min(60)
      .max(720)
      .default(240),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),

    // Resend email configuration
    RESEND_API_KEY: optionalSecret,
    EMAIL_FROM: optionalEmail,

    BOOTSTRAP_ADMIN_EMAIL: optionalEmail,
    BOOTSTRAP_ADMIN_NAME: optionalName,
    BOOTSTRAP_ADMIN_PASSWORD: optionalBootstrapPassword,
  })
  .superRefine((values, context) => {
    const bootstrapValues = [
      values.BOOTSTRAP_ADMIN_EMAIL,
      values.BOOTSTRAP_ADMIN_NAME,
      values.BOOTSTRAP_ADMIN_PASSWORD,
    ];

    if (bootstrapValues.some(Boolean) && !bootstrapValues.every(Boolean)) {
      context.addIssue({
        code: "custom",
        message: "Configure all bootstrap admin values together.",
      });
    }

    if (
      values.NODE_ENV === "production" &&
      (!values.RESEND_API_KEY || !values.EMAIL_FROM)
    ) {
      context.addIssue({
        code: "custom",
        message: "Production requires RESEND_API_KEY and EMAIL_FROM.",
      });
    }

    const cloudinaryValues = [
      values.CLOUDINARY_CLOUD_NAME,
      values.CLOUDINARY_API_KEY,
      values.CLOUDINARY_API_SECRET,
    ];

    if (cloudinaryValues.some(Boolean) && !cloudinaryValues.every(Boolean)) {
      context.addIssue({
        code: "custom",
        message: "Configure all Cloudinary settings together.",
      });
    }

    if (values.NODE_ENV === "production" && !cloudinaryValues.every(Boolean)) {
      context.addIssue({
        code: "custom",
        message:
          "Production requires Cloudinary credentials for durable employee photos and file uploads.",
      });
    }

    if (values.JWT_ACCESS_SECRET === values.JWT_REFRESH_SECRET) {
      context.addIssue({
        code: "custom",
        message: "Access and refresh token secrets must be different.",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Invalid server environment:",
    parsed.error.flatten().fieldErrors,
  );
  process.exit(1);
}

export const env = parsed.data;
