import { useState } from "react";
import { message } from "antd";
import { CourseSection, LOCALES, Locale } from "../../../../../types/course";
import { useCreateSection, useUpdateSection } from "../../../hooks/useCourses";
import { LOCALE_LABELS, inputClass, useTx } from "../courseUtils";
import ModalShell, { FieldError, FieldLabel } from "./ModalShell";

interface Props {
  courseId: string;
  section?: CourseSection | null;
  nextOrder: number;
  onClose: () => void;
}

export default function SectionModal({ courseId, section, nextOrder, onClose }: Props) {
  const { tx } = useTx();
  const createSection = useCreateSection(courseId);
  const updateSection = useUpdateSection(courseId);

  const [titles, setTitles] = useState<Record<Locale, string>>(() => {
    const initial = { ar: "", en: "", fr: "" };
    section?.translations.forEach((item) => {
      if (LOCALES.includes(item.locale as Locale)) initial[item.locale as Locale] = item.title;
    });
    return initial;
  });
  const [order, setOrder] = useState(String(section?.order ?? nextOrder));
  const [error, setError] = useState("");

  const submit = () => {
    const translations = LOCALES.filter((locale) => titles[locale].trim()).map((locale) => ({
      locale,
      title: titles[locale].trim(),
    }));
    if (!translations.length) return setError(tx("اكتب عنوان بلغة واحدة على الأقل", "Enter a title in at least one language"));
    if (translations.some((item) => item.title.length < 2)) return setError(tx("العنوان حرفين على الأقل", "Title must be at least 2 characters"));
    setError("");

    const payload = { translations, order: Math.max(1, Number(order) || 1) };
    const options = {
      onSuccess: () => {
        message.success(tx("تم الحفظ", "Saved"));
        onClose();
      },
    };
    if (section) updateSection.mutate({ sectionId: section.id, payload }, options);
    else createSection.mutate({ courseId, payload }, options);
  };

  return (
    <ModalShell
      title={section ? tx("تعديل القسم", "Edit section") : tx("إضافة قسم", "Add section")}
      onClose={onClose}
      onSubmit={submit}
      isSaving={createSection.isPending || updateSection.isPending}
    >
      {LOCALES.map((locale) => (
        <div key={locale}>
          <FieldLabel>
            {tx("العنوان", "Title")} ({tx(LOCALE_LABELS[locale].ar, LOCALE_LABELS[locale].en)})
          </FieldLabel>
          <input
            dir={locale === "ar" ? "rtl" : "ltr"}
            value={titles[locale]}
            onChange={(event) => setTitles((current) => ({ ...current, [locale]: event.target.value }))}
            className={inputClass()}
          />
        </div>
      ))}
      <div>
        <FieldLabel>{tx("الترتيب", "Order")}</FieldLabel>
        <input type="number" min={1} value={order} onChange={(event) => setOrder(event.target.value)} className={inputClass()} />
      </div>
      <FieldError message={error} />
    </ModalShell>
  );
}
