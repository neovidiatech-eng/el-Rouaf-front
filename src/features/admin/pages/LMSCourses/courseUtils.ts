import { baseURL } from "../../../../consts";
import {
  CourseItem,
  CourseLevel,
  CourseOrderStatus,
  CourseStatus,
  EnrollmentType,
  LessonType,
  Locale,
  QuestionType,
} from "../../../../types/course";
import { useLanguage } from "../../../../contexts/LanguageContext";

/** Inline bilingual text, same approach as Pagination/CourseViewer. */
export const useTx = () => {
  const { language } = useLanguage();
  const isAr = language === "ar";
  return { tx: (ar: string, en: string) => (isAr ? ar : en), language, isAr };
};

/** Picks the translation for the UI language, then English, then the first one. */
export const pickTranslation = <T extends { locale: string }>(translations: T[] | undefined, language: string) => {
  const list = translations ?? [];
  return list.find((item) => item.locale === language) ?? list.find((item) => item.locale === "en") ?? list[0];
};

export const courseTitle = (course: CourseItem, language: string) =>
  pickTranslation(course.translations, language)?.title ?? "";

export const categoryName = (
  category: { translations?: { locale: string; name: string }[] } | null | undefined,
  language: string,
) => pickTranslation(category?.translations, language)?.name ?? "";

export const mediaUrl = (path: string | null | undefined) => {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : `${baseURL}/${path.replace(/^\/+/, "")}`;
};

export const getYoutubeThumbnail = (url: string): string | null => {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : null;
};

export const courseThumbnail = (course: CourseItem) =>
  mediaUrl(course.thumbnail) ?? (course.previewVideoUrl ? getYoutubeThumbnail(course.previewVideoUrl) : null);

export const formatPrice = (value: string | number | null | undefined, currency: string) => {
  if (value === null || value === undefined || value === "") return "";
  return `${Number(value).toLocaleString()} ${currency}`;
};

type Labels<K extends string> = Record<K, { ar: string; en: string }>;

export const LOCALE_LABELS: Labels<Locale> = {
  ar: { ar: "العربية", en: "Arabic" },
  en: { ar: "الإنجليزية", en: "English" },
  fr: { ar: "الفرنسية", en: "French" },
};

export const LEVEL_LABELS: Labels<CourseLevel> = {
  BEGINNER: { ar: "مبتدئ", en: "Beginner" },
  INTERMEDIATE: { ar: "متوسط", en: "Intermediate" },
  ADVANCED: { ar: "متقدم", en: "Advanced" },
  ALL_LEVELS: { ar: "كل المستويات", en: "All levels" },
};

export const STATUS_LABELS: Labels<CourseStatus> = {
  DRAFT: { ar: "مسودة", en: "Draft" },
  PUBLISHED: { ar: "منشور", en: "Published" },
  ARCHIVED: { ar: "مؤرشف", en: "Archived" },
  SCHEDULED: { ar: "مجدول", en: "Scheduled" },
};

export const STATUS_STYLES: Record<CourseStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  PUBLISHED: "bg-green-100 text-green-700",
  ARCHIVED: "bg-amber-100 text-amber-700",
  SCHEDULED: "bg-blue-100 text-blue-700",
};

export const ENROLLMENT_LABELS: Labels<EnrollmentType> = {
  PAID: { ar: "مدفوع", en: "Paid" },
  FREE: { ar: "مجاني", en: "Free" },
};

export const LESSON_TYPE_LABELS: Labels<LessonType> = {
  VIDEO: { ar: "فيديو", en: "Video" },
  PDF: { ar: "ملف PDF", en: "PDF" },
  TEXT: { ar: "نص", en: "Text" },
  QUIZ: { ar: "اختبار", en: "Quiz" },
};

export const QUESTION_TYPE_LABELS: Labels<QuestionType> = {
  MCQ: { ar: "اختيار من متعدد", en: "Multiple choice" },
  TRUE_FALSE: { ar: "صح / خطأ", en: "True / False" },
  WRITTEN: { ar: "مقالي", en: "Written" },
};

export const ORDER_STATUS_LABELS: Labels<CourseOrderStatus> = {
  PENDING: { ar: "قيد المراجعة", en: "Pending" },
  APPROVED: { ar: "مقبول", en: "Approved" },
  REJECTED: { ar: "مرفوض", en: "Rejected" },
  CANCELLED: { ar: "ملغي", en: "Cancelled" },
};

export const ORDER_STATUS_STYLES: Record<CourseOrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-600",
};

/** "a\nb\n\nc" -> ["a", "b", "c"] */
export const linesToList = (value: string) =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export const inputClass = (hasError?: boolean) =>
  `w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 text-start ${
    hasError ? "border-red-500 focus:ring-red-200" : "border-gray-200 focus:ring-blue-500"
  }`;
