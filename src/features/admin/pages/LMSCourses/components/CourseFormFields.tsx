import { useRef, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { Film, Upload, X } from "lucide-react";
import CustomSelect from "../../../../../components/ui/CustomSelect";
import { CourseFormData } from "../../../../../lib/schemas/CourseSchema";
import { COURSE_LEVELS, COURSE_STATUSES, ENROLLMENT_TYPES, LOCALES, Locale } from "../../../../../types/course";
import {
  ENROLLMENT_LABELS,
  LEVEL_LABELS,
  LOCALE_LABELS,
  STATUS_LABELS,
  inputClass,
  mediaUrl,
  useTx,
} from "../courseUtils";

interface Props {
  categories: { value: string; label: string }[];
  subjects: { value: string; label: string }[];
}

const LANGUAGE_OPTIONS = [
  { value: "arabic", ar: "العربية", en: "Arabic" },
  { value: "english", ar: "الإنجليزية", en: "English" },
  { value: "french", ar: "الفرنسية", en: "French" },
];

const Label = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
  <label className="block text-sm font-medium text-gray-700 mb-1 text-start">
    {children} {required && <span className="text-red-500">*</span>}
  </label>
);

const ErrorText = ({ message }: { message?: string }) =>
  message ? <p className="text-red-500 text-xs mt-1 text-start">{message}</p> : null;

export default function CourseFormFields({ categories, subjects }: Props) {
  const { tx, isAr } = useTx();
  const {
    register,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<CourseFormData>();
  const [activeLocale, setActiveLocale] = useState<Locale>(isAr ? "ar" : "en");
  const thumbnailRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  const enrollmentType = watch("enrollmentType");
  const status = watch("status");
  const thumbnailPreview = watch("thumbnailPreview");
  const previewVideoFile = watch("previewVideoFile");
  const previewVideoUrl = watch("previewVideoUrl");
  const translations = watch("translations");

  const translationErrors = errors.translations as
    | Partial<Record<Locale, { title?: { message?: string }; description?: { message?: string } }>>
    | undefined;

  const options = <T extends string>(values: T[], labels: Record<T, { ar: string; en: string }>) =>
    values.map((value) => ({ value, label: tx(labels[value].ar, labels[value].en) }));

  const handleThumbnail = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setValue("thumbnailFile", file, { shouldDirty: true });
    setValue("thumbnailPreview", URL.createObjectURL(file));
  };

  const handleVideo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setValue("previewVideoFile", file, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Translations */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-800">{tx("بيانات الكورس", "Course details")}</h3>
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {LOCALES.map((locale) => {
              const hasError = Boolean(translationErrors?.[locale]);
              const isFilled = Boolean(translations?.[locale]?.title?.trim());
              return (
                <button
                  key={locale}
                  type="button"
                  onClick={() => setActiveLocale(locale)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    activeLocale === locale ? "bg-white shadow-sm text-gray-800" : "text-gray-500"
                  } ${hasError ? "ring-1 ring-red-400" : ""}`}
                >
                  {tx(LOCALE_LABELS[locale].ar, LOCALE_LABELS[locale].en)}
                  {isFilled && <span className="ms-1 text-green-600">•</span>}
                </button>
              );
            })}
          </div>
        </div>
        <p className="text-xs text-gray-400 text-start">
          {tx(
            "املأ لغة واحدة على الأقل. اللغات الفاضية مش هتتبعت.",
            "Fill at least one language. Empty languages are not sent.",
          )}
        </p>

        {LOCALES.map((locale) => (
          <div key={locale} className={activeLocale === locale ? "space-y-3" : "hidden"} dir={locale === "ar" ? "rtl" : "ltr"}>
            <div>
              <Label required>{tx("عنوان الكورس", "Course title")}</Label>
              <input
                {...register(`translations.${locale}.title`)}
                className={inputClass(Boolean(translationErrors?.[locale]?.title))}
              />
              <ErrorText message={translationErrors?.[locale]?.title?.message} />
            </div>
            <div>
              <Label required>{tx("الوصف", "Description")}</Label>
              <textarea
                rows={3}
                {...register(`translations.${locale}.description`)}
                className={`${inputClass(Boolean(translationErrors?.[locale]?.description))} resize-none`}
              />
              <ErrorText message={translationErrors?.[locale]?.description?.message} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label>{tx("ماذا سيتعلم الطالب (سطر لكل نقطة)", "What you'll learn (one per line)")}</Label>
                <textarea rows={3} {...register(`translations.${locale}.whatYouWillLearn`)} className={`${inputClass()} resize-none`} />
              </div>
              <div>
                <Label>{tx("المتطلبات (سطر لكل نقطة)", "Requirements (one per line)")}</Label>
                <textarea rows={3} {...register(`translations.${locale}.requirements`)} className={`${inputClass()} resize-none`} />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Classification */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Controller
          name="categoryId"
          control={control}
          render={({ field }) => (
            <CustomSelect
              label={`${tx("التصنيف", "Category")} *`}
              value={field.value || undefined}
              onChange={field.onChange}
              options={categories}
              placeholder={tx("اختر التصنيف", "Select category")}
              error={errors.categoryId?.message}
            />
          )}
        />
        <Controller
          name="subjectId"
          control={control}
          render={({ field }) => (
            <CustomSelect
              label={tx("المادة (اختياري)", "Subject (optional)")}
              value={field.value || undefined}
              onChange={(value) => field.onChange(value ?? "")}
              allowClear
              options={subjects}
              placeholder={tx("اختر المادة", "Select subject")}
            />
          )}
        />
        <Controller
          name="level"
          control={control}
          render={({ field }) => (
            <CustomSelect label={tx("المستوى", "Level")} value={field.value} onChange={field.onChange} options={options(COURSE_LEVELS, LEVEL_LABELS)} />
          )}
        />
        <Controller
          name="language"
          control={control}
          render={({ field }) => (
            <CustomSelect
              label={tx("لغة الكورس", "Course language")}
              value={field.value}
              onChange={field.onChange}
              options={LANGUAGE_OPTIONS.map((item) => ({ value: item.value, label: tx(item.ar, item.en) }))}
            />
          )}
        />
        <Controller
          name="status"
          control={control}
          render={({ field }) => (
            <CustomSelect label={tx("الحالة", "Status")} value={field.value} onChange={field.onChange} options={options(COURSE_STATUSES, STATUS_LABELS)} />
          )}
        />
        {status === "SCHEDULED" ? (
          <div>
            <Label required>{tx("موعد النشر", "Publish at")}</Label>
            <input type="datetime-local" {...register("scheduledAt")} className={inputClass(Boolean(errors.scheduledAt))} />
            <ErrorText message={errors.scheduledAt?.message} />
          </div>
        ) : (
          <div />
        )}
      </section>

      {/* Pricing */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-800 text-start">{tx("السعر", "Pricing")}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Controller
            name="enrollmentType"
            control={control}
            render={({ field }) => (
              <CustomSelect
                label={tx("نوع الاشتراك", "Enrollment")}
                value={field.value}
                onChange={field.onChange}
                options={options(ENROLLMENT_TYPES, ENROLLMENT_LABELS)}
              />
            )}
          />
          <div>
            <Label required>{tx("العملة", "Currency")}</Label>
            <input {...register("currency")} className={inputClass(Boolean(errors.currency))} disabled={enrollmentType === "FREE"} />
          </div>
          {enrollmentType === "PAID" && (
            <>
              <div>
                <Label required>{tx("السعر الأصلي", "Original price")}</Label>
                <input type="number" min={0} step="0.01" {...register("originalPrice")} className={inputClass(Boolean(errors.originalPrice))} />
                <ErrorText message={errors.originalPrice?.message} />
              </div>
              <div>
                <Label>{tx("سعر الخصم (اختياري)", "Sale price (optional)")}</Label>
                <input type="number" min={0} step="0.01" {...register("salePrice")} className={inputClass(Boolean(errors.salePrice))} />
                <ErrorText message={errors.salePrice?.message} />
              </div>
            </>
          )}
        </div>
      </section>

      {/* Extra */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <Label>{tx("المدة بالساعات", "Duration (hours)")}</Label>
          <input type="number" min={0} step="0.5" {...register("durationHours")} className={inputClass(Boolean(errors.durationHours))} />
        </div>
        <div>
          <Label>{tx("الكلمات المفتاحية (مفصولة بفاصلة)", "Tags (comma separated)")}</Label>
          <input {...register("tags")} className={inputClass()} />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-700 md:col-span-2">
          <input type="checkbox" {...register("hasCertificate")} className="w-4 h-4" />
          {tx("الكورس يمنح شهادة", "Course grants a certificate")}
        </label>
      </section>

      {/* Media */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <Label>{tx("صورة الكورس", "Thumbnail")}</Label>
          <div
            onClick={() => thumbnailRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-blue-400 transition-colors"
          >
            {thumbnailPreview ? (
              <img
                src={thumbnailPreview.startsWith("blob:") ? thumbnailPreview : mediaUrl(thumbnailPreview) ?? ""}
                alt="thumbnail"
                className="w-full h-32 object-cover"
              />
            ) : (
              <div className="h-32 flex flex-col items-center justify-center gap-2 text-gray-400">
                <Upload className="w-6 h-6" />
                <p className="text-sm">{tx("اضغط لرفع صورة", "Click to upload")}</p>
              </div>
            )}
          </div>
          <input ref={thumbnailRef} type="file" accept="image/*" className="hidden" onChange={handleThumbnail} />
        </div>
        <div>
          <Label>{tx("فيديو تعريفي", "Preview video")}</Label>
          <div
            onClick={() => videoRef.current?.click()}
            className="h-32 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 transition-colors flex flex-col items-center justify-center gap-2 text-gray-400 px-3 text-center"
          >
            <Film className="w-6 h-6" />
            {previewVideoFile ? (
              <span className="flex items-center gap-2 text-sm text-gray-700 break-all">
                {previewVideoFile.name}
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setValue("previewVideoFile", null);
                    if (videoRef.current) videoRef.current.value = "";
                  }}
                >
                  <X className="w-4 h-4 text-red-500" />
                </button>
              </span>
            ) : (
              <p className="text-sm">
                {previewVideoUrl ? tx("يوجد فيديو — اضغط للاستبدال", "Video set — click to replace") : tx("اضغط لرفع فيديو", "Click to upload")}
              </p>
            )}
          </div>
          <input ref={videoRef} type="file" accept="video/*" className="hidden" onChange={handleVideo} />
        </div>
      </section>
    </div>
  );
}
