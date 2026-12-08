import { useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { message } from "antd";
import { useTranslation } from "react-i18next";
import {
  CourseFormData,
  getCourseFormDefaults,
  getCourseSchema,
  toCoursePayload,
} from "../../lib/schemas/CourseSchema";
import CourseFormFields from "../../features/admin/pages/LMSCourses/components/CourseFormFields";
import { CourseItem } from "../../types/course";
import { useCreateCourse, useUpdateCourse } from "../../features/admin/hooks/useCourses";
import { useCategories } from "../../features/admin/hooks/useCategories";
import { useSubjects } from "../../features/admin/hooks/useSubjects";
import { categoryName, useTx } from "../../features/admin/pages/LMSCourses/courseUtils";

interface CourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course?: CourseItem | null;
}

export default function CourseModal({ isOpen, onClose, course }: CourseModalProps) {
  const { t } = useTranslation();
  const { tx, language, isAr } = useTx();
  const { data: categoriesResponse } = useCategories();
  const { data: subjectsResponse } = useSubjects();
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const isSaving = createCourse.isPending || updateCourse.isPending;

  const categories = useMemo(
    () =>
      (categoriesResponse?.data?.categories ?? []).map((category) => ({
        value: category.id,
        label: categoryName(category, language) || category.slug,
      })),
    [categoriesResponse, language],
  );

  const subjects = useMemo(
    () =>
      ((subjectsResponse?.subjects ?? []) as { id: string; name_ar: string; name_en: string }[]).map((subject) => ({
        value: subject.id,
        label: isAr ? subject.name_ar : subject.name_en,
      })),
    [subjectsResponse, isAr],
  );

  const methods = useForm<CourseFormData>({
    resolver: zodResolver(getCourseSchema(t)),
    defaultValues: getCourseFormDefaults(course),
  });
  const { reset, handleSubmit } = methods;

  useEffect(() => {
    if (isOpen) reset(getCourseFormDefaults(course));
  }, [isOpen, course, reset]);

  if (!isOpen) return null;

  const onSubmit = (data: CourseFormData) => {
    const payload = toCoursePayload(data);
    const files = { thumbnail: data.thumbnailFile, previewVideo: data.previewVideoFile };
    const options = {
      onSuccess: () => {
        message.success(course ? tx("تم تحديث الكورس", "Course updated") : tx("تم إضافة الكورس", "Course created"));
        onClose();
      },
    };

    if (course) {
      updateCourse.mutate({ id: course.id, payload, files }, options);
    } else {
      createCourse.mutate({ payload, files }, options);
    }
  };

  return (
    <div className="fixed inset-0 !mt-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto no-scrollbar flex flex-col"
        dir={isAr ? "rtl" : "ltr"}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 bg-[var(--color-primary)] px-8 py-5 flex items-center justify-between rounded-t-2xl z-50">
          <h2 className="text-xl font-bold text-white">{course ? t("edit_course") : t("add_new_course")}</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-colors">
            <X className="w-5 h-5 text-white/80" />
          </button>
        </div>

        <div className="p-8">
          <FormProvider {...methods}>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <CourseFormFields categories={categories} subjects={subjects} />

              <div className="flex gap-4 pt-6 border-t border-gray-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 px-6 py-3 btn-primary text-white rounded-xl text-sm font-medium transition-all shadow-lg disabled:opacity-60"
                >
                  {isSaving ? tx("جاري الحفظ...", "Saving...") : course ? t("save_changes") : t("add")}
                </button>
              </div>
            </form>
          </FormProvider>
        </div>
      </div>
    </div>
  );
}
