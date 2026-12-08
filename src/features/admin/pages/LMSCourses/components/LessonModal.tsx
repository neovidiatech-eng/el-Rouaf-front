import { useState } from "react";
import { message } from "antd";
import { CourseLesson, LESSON_TYPES, LOCALES, LessonType, Locale } from "../../../../../types/course";
import CustomSelect from "../../../../../components/ui/CustomSelect";
import { useCreateLesson, useUpdateLesson } from "../../../hooks/useCourses";
import { LESSON_TYPE_LABELS, LOCALE_LABELS, inputClass, useTx } from "../courseUtils";
import ModalShell, { FieldError, FieldLabel } from "./ModalShell";

interface Props {
  courseId: string;
  sectionId: string;
  lesson?: CourseLesson | null;
  nextOrder: number;
  onClose: () => void;
}

type Translations = Record<Locale, { title: string; description: string }>;

export default function LessonModal({ courseId, sectionId, lesson, nextOrder, onClose }: Props) {
  const { tx } = useTx();
  const createLesson = useCreateLesson(courseId);
  const updateLesson = useUpdateLesson(courseId);

  const [translations, setTranslations] = useState<Translations>(() => {
    const initial: Translations = {
      ar: { title: "", description: "" },
      en: { title: "", description: "" },
      fr: { title: "", description: "" },
    };
    lesson?.translations.forEach((item) => {
      if (LOCALES.includes(item.locale as Locale)) {
        initial[item.locale as Locale] = { title: item.title, description: item.description ?? "" };
      }
    });
    return initial;
  });
  const [type, setType] = useState<LessonType>(lesson?.type ?? "VIDEO");
  const [contentUrl, setContentUrl] = useState(lesson?.contentUrl ?? "");
  const [duration, setDuration] = useState(String(lesson?.durationMinutes ?? ""));
  const [order, setOrder] = useState(String(lesson?.order ?? nextOrder));
  const [isFreePreview, setIsFreePreview] = useState(lesson?.isFreePreview ?? false);
  const [error, setError] = useState("");

  const setField = (locale: Locale, field: "title" | "description", value: string) =>
    setTranslations((current) => ({ ...current, [locale]: { ...current[locale], [field]: value } }));

  const submit = () => {
    const filled = LOCALES.filter((locale) => translations[locale].title.trim());
    if (!filled.length) return setError(tx("اكتب عنوان بلغة واحدة على الأقل", "Enter a title in at least one language"));
    if (filled.some((locale) => translations[locale].title.trim().length < 2)) {
      return setError(tx("العنوان حرفين على الأقل", "Title must be at least 2 characters"));
    }
    if ((type === "VIDEO" || type === "PDF") && !contentUrl.trim()) {
      return setError(tx("رابط المحتوى مطلوب للفيديو والـ PDF", "Content URL is required for video and PDF lessons"));
    }
    setError("");

    const payload = {
      type,
      contentUrl: contentUrl.trim() || null,
      durationMinutes: Number(duration) || 0,
      order: Math.max(1, Number(order) || 1),
      isFreePreview,
      translations: filled.map((locale) => ({
        locale,
        title: translations[locale].title.trim(),
        description: translations[locale].description.trim() || null,
      })),
    };
    const options = {
      onSuccess: () => {
        message.success(tx("تم الحفظ", "Saved"));
        onClose();
      },
    };
    if (lesson) updateLesson.mutate({ lessonId: lesson.id, payload }, options);
    else createLesson.mutate({ sectionId, payload }, options);
  };

  return (
    <ModalShell
      title={lesson ? tx("تعديل الدرس", "Edit lesson") : tx("إضافة درس", "Add lesson")}
      onClose={onClose}
      onSubmit={submit}
      isSaving={createLesson.isPending || updateLesson.isPending}
      size="lg"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <CustomSelect
          label={tx("نوع الدرس", "Lesson type")}
          value={type}
          onChange={setType}
          options={LESSON_TYPES.map((value) => ({ value, label: tx(LESSON_TYPE_LABELS[value].ar, LESSON_TYPE_LABELS[value].en) }))}
        />
        <div>
          <FieldLabel>{tx("المدة (دقائق)", "Duration (minutes)")}</FieldLabel>
          <input type="number" min={0} value={duration} onChange={(event) => setDuration(event.target.value)} className={inputClass()} />
        </div>
        <div>
          <FieldLabel>{tx("الترتيب", "Order")}</FieldLabel>
          <input type="number" min={1} value={order} onChange={(event) => setOrder(event.target.value)} className={inputClass()} />
        </div>
      </div>

      <div>
        <FieldLabel required={type === "VIDEO" || type === "PDF"}>{tx("رابط المحتوى", "Content URL")}</FieldLabel>
        <input
          dir="ltr"
          value={contentUrl}
          onChange={(event) => setContentUrl(event.target.value)}
          placeholder="https://..."
          className={inputClass()}
        />
        <p className="text-xs text-gray-400 mt-1 text-start">
          {tx(
            "YouTube / Vimeo / Google Drive أو رابط مباشر. رفع الملفات للدروس غير متاح حالياً من الـ API.",
            "YouTube / Vimeo / Google Drive or a direct link. Uploading lesson files is not supported by the API yet.",
          )}
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={isFreePreview} onChange={(event) => setIsFreePreview(event.target.checked)} className="w-4 h-4" />
        {tx("معاينة مجانية (متاح بدون اشتراك)", "Free preview (available without enrollment)")}
      </label>

      {LOCALES.map((locale) => (
        <fieldset key={locale} className="border border-gray-100 rounded-xl p-3 space-y-2" dir={locale === "ar" ? "rtl" : "ltr"}>
          <legend className="text-xs font-semibold text-gray-500 px-1">{tx(LOCALE_LABELS[locale].ar, LOCALE_LABELS[locale].en)}</legend>
          <input
            value={translations[locale].title}
            onChange={(event) => setField(locale, "title", event.target.value)}
            placeholder={tx("عنوان الدرس", "Lesson title")}
            className={inputClass()}
          />
          <textarea
            rows={type === "TEXT" ? 5 : 2}
            value={translations[locale].description}
            onChange={(event) => setField(locale, "description", event.target.value)}
            placeholder={type === "TEXT" ? tx("محتوى الدرس", "Lesson content") : tx("وصف (اختياري)", "Description (optional)")}
            className={`${inputClass()} resize-none`}
          />
        </fieldset>
      ))}
      <FieldError message={error} />
    </ModalShell>
  );
}
