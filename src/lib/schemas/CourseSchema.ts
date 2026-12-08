import { z } from "zod";
import {
  COURSE_LEVELS,
  COURSE_STATUSES,
  CourseItem,
  CoursePayload,
  CourseTranslationInput,
  ENROLLMENT_TYPES,
  LOCALES,
  Locale,
} from "../../types/course";

type TFunc = (key: string, options?: Record<string, unknown>) => string;

const translationSchema = z.object({
  title: z.string(),
  description: z.string(),
  whatYouWillLearn: z.string(),
  requirements: z.string(),
});

const isNumber = (value: string) => value.trim() !== "" && !Number.isNaN(Number(value)) && Number(value) >= 0;

/**
 * Form model for POST/PATCH /courses. Numbers are kept as strings while editing and converted
 * in `toCoursePayload`. Rules mirror the API's Joi schema (title >= 3, description >= 10, ...).
 */
export const getCourseSchema = (t: TFunc) =>
  z
    .object({
      translations: z.object({ ar: translationSchema, en: translationSchema, fr: translationSchema }),
      categoryId: z.string().min(1, t("validation.required")),
      subjectId: z.string(),
      level: z.enum(COURSE_LEVELS as [string, ...string[]]),
      status: z.enum(COURSE_STATUSES as [string, ...string[]]),
      enrollmentType: z.enum(ENROLLMENT_TYPES as [string, ...string[]]),
      language: z.string().min(1, t("validation.required")),
      originalPrice: z.string(),
      salePrice: z.string(),
      currency: z.string().min(1, t("validation.required")),
      durationHours: z.string(),
      hasCertificate: z.boolean(),
      tags: z.string(),
      scheduledAt: z.string(),
      thumbnailFile: z.instanceof(File).nullable(),
      thumbnailPreview: z.string(),
      previewVideoFile: z.instanceof(File).nullable(),
      previewVideoUrl: z.string(),
    })
    .superRefine((data, ctx) => {
      const filled = LOCALES.filter((locale) => {
        const item = data.translations[locale];
        return item.title.trim() || item.description.trim();
      });

      if (!filled.length) {
        ctx.addIssue({ code: "custom", path: ["translations", "ar", "title"], message: t("validation.required") });
      }

      filled.forEach((locale) => {
        const item = data.translations[locale];
        if (item.title.trim().length < 3) {
          ctx.addIssue({
            code: "custom",
            path: ["translations", locale, "title"],
            message: t("validation.min", { count: 3 }),
          });
        }
        if (item.description.trim().length < 10) {
          ctx.addIssue({
            code: "custom",
            path: ["translations", locale, "description"],
            message: t("validation.min", { count: 10 }),
          });
        }
      });

      if (data.enrollmentType === "PAID") {
        if (!isNumber(data.originalPrice) || Number(data.originalPrice) <= 0) {
          ctx.addIssue({ code: "custom", path: ["originalPrice"], message: t("validation.required") });
        }
        if (data.salePrice.trim()) {
          if (!isNumber(data.salePrice)) {
            ctx.addIssue({ code: "custom", path: ["salePrice"], message: t("validation.required") });
          } else if (Number(data.salePrice) > Number(data.originalPrice)) {
            ctx.addIssue({ code: "custom", path: ["salePrice"], message: "≤ " + data.originalPrice });
          }
        }
      }

      if (data.durationHours.trim() && !isNumber(data.durationHours)) {
        ctx.addIssue({ code: "custom", path: ["durationHours"], message: t("validation.required") });
      }

      if (data.status === "SCHEDULED" && !data.scheduledAt) {
        ctx.addIssue({ code: "custom", path: ["scheduledAt"], message: t("validation.required") });
      }
    });

export type CourseFormData = z.infer<ReturnType<typeof getCourseSchema>>;

const emptyTranslation = () => ({ title: "", description: "", whatYouWillLearn: "", requirements: "" });

export const getCourseFormDefaults = (course?: CourseItem | null): CourseFormData => {
  const translations = { ar: emptyTranslation(), en: emptyTranslation(), fr: emptyTranslation() };
  course?.translations.forEach((item) => {
    if (!LOCALES.includes(item.locale as Locale)) return;
    translations[item.locale as Locale] = {
      title: item.title ?? "",
      description: item.description ?? "",
      whatYouWillLearn: (item.whatYouWillLearn ?? []).join("\n"),
      requirements: (item.requirements ?? []).join("\n"),
    };
  });

  return {
    translations,
    categoryId: course?.categoryId ?? "",
    subjectId: course?.subjectId ?? "",
    level: course?.level ?? "BEGINNER",
    status: course?.status ?? "DRAFT",
    enrollmentType: course?.enrollmentType ?? "PAID",
    language: course?.language ?? "arabic",
    originalPrice: course ? String(Number(course.originalPrice)) : "",
    salePrice: course?.salePrice ? String(Number(course.salePrice)) : "",
    currency: course?.currency ?? "EGP",
    durationHours: course?.durationHours ? String(course.durationHours) : "",
    hasCertificate: course?.hasCertificate ?? true,
    tags: (course?.tags ?? []).join(", "),
    // datetime-local wants "YYYY-MM-DDTHH:mm" in local time
    scheduledAt: course?.scheduledAt ? toLocalInput(course.scheduledAt) : "",
    thumbnailFile: null,
    thumbnailPreview: course?.thumbnail ?? "",
    previewVideoFile: null,
    previewVideoUrl: course?.previewVideoUrl ?? "",
  };
};

const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const toList = (value: string) =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export const toCoursePayload = (data: CourseFormData): CoursePayload => {
  const translations: CourseTranslationInput[] = LOCALES.filter((locale) => data.translations[locale].title.trim()).map(
    (locale) => ({
      locale,
      title: data.translations[locale].title.trim(),
      description: data.translations[locale].description.trim(),
      whatYouWillLearn: toList(data.translations[locale].whatYouWillLearn),
      requirements: toList(data.translations[locale].requirements),
    }),
  );

  const isFree = data.enrollmentType === "FREE";

  return {
    categoryId: data.categoryId,
    subjectId: data.subjectId || null,
    level: data.level as CoursePayload["level"],
    status: data.status as CoursePayload["status"],
    enrollmentType: data.enrollmentType as CoursePayload["enrollmentType"],
    language: data.language,
    originalPrice: isFree ? 0 : Number(data.originalPrice),
    salePrice: isFree || !data.salePrice.trim() ? null : Number(data.salePrice),
    currency: data.currency,
    durationHours: data.durationHours.trim() ? Number(data.durationHours) : undefined,
    hasCertificate: data.hasCertificate,
    tags: data.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    scheduledAt: data.status === "SCHEDULED" && data.scheduledAt ? new Date(data.scheduledAt).toISOString() : null,
    translations,
  };
};
