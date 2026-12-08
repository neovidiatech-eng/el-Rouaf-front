import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Edit,
  ExternalLink,
  FileQuestion,
  FileText,
  Plus,
  PlayCircle,
  Star,
  Trash2,
  Type,
  Users,
} from "lucide-react";
import { useConfirm } from "../../../../../hooks/useConfirm";
import CourseModal from "../../../../../components/modals/CourseModal";
import CustomSelect from "../../../../../components/ui/CustomSelect";
import { TableSkeleton } from "../../../../../components/ui/CustomSkeleton";
import { COURSE_STATUSES, CourseLesson, CourseSection, CourseStatus, LessonType } from "../../../../../types/course";
import {
  useCourseById,
  useDeleteLesson,
  useDeleteSection,
  useDeleteSectionQuiz,
  useUpdateCourseStatus,
} from "../../../hooks/useCourses";
import {
  ENROLLMENT_LABELS,
  LEVEL_LABELS,
  LESSON_TYPE_LABELS,
  STATUS_LABELS,
  STATUS_STYLES,
  categoryName,
  courseThumbnail,
  formatPrice,
  pickTranslation,
  useTx,
} from "../courseUtils";
import LessonModal from "./LessonModal";
import QuizModal from "./QuizModal";
import QuizSubmissionsModal from "./QuizSubmissionsModal";
import SectionModal from "./SectionModal";

const LESSON_ICONS: Record<LessonType, React.ComponentType<{ className?: string }>> = {
  VIDEO: PlayCircle,
  PDF: FileText,
  TEXT: Type,
  QUIZ: FileQuestion,
};

type Dialog =
  | { kind: "course" }
  | { kind: "section"; section: CourseSection | null }
  | { kind: "lesson"; sectionId: string; lesson: CourseLesson | null; nextOrder: number }
  | { kind: "quiz"; sectionId: string; hasQuiz: boolean }
  | { kind: "submissions"; quizId: string; quizTitle: string }
  | null;

export default function CourseContentManager({ courseId, onBack }: { courseId: string; onBack: () => void }) {
  const { tx, language, isAr } = useTx();
  const { confirm, ConfirmDialog } = useConfirm();
  const { data: course, isLoading, isError } = useCourseById(courseId);
  const updateStatus = useUpdateCourseStatus();
  const deleteSection = useDeleteSection(courseId);
  const deleteLesson = useDeleteLesson(courseId);
  const deleteQuiz = useDeleteSectionQuiz(courseId);
  const [dialog, setDialog] = useState<Dialog>(null);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const backButton = (
    <button
      onClick={onBack}
      className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm hover:text-gray-900"
    >
      <BackIcon className="h-4 w-4" />
      {tx("رجوع للكورسات", "Back to courses")}
    </button>
  );

  if (isLoading) return <TableSkeleton />;
  if (isError || !course) {
    return (
      <div className="space-y-4" dir={isAr ? "rtl" : "ltr"}>
        {backButton}
        <p className="text-center text-gray-400 py-16">{tx("لم يتم العثور على الكورس", "Course not found")}</p>
      </div>
    );
  }

  const translation = pickTranslation(course.translations, language);
  const sections = [...(course.sections ?? [])].sort((a, b) => a.order - b.order);
  const thumb = courseThumbnail(course);

  const askDelete = async (title: string, onConfirm: () => void) => {
    if (await confirm({ title: tx("تأكيد الحذف", "Confirm delete"), message: `${tx("هل تريد حذف", "Delete")} "${title}"؟` })) onConfirm();
  };

  return (
    <div className="space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backButton}
        <div className="flex items-center gap-2">
          <div className="w-44">
            <CustomSelect
              value={course.status}
              onChange={(status: CourseStatus) => updateStatus.mutate({ id: course.id, status })}
              disabled={updateStatus.isPending}
              options={COURSE_STATUSES.map((value) => ({ value, label: tx(STATUS_LABELS[value].ar, STATUS_LABELS[value].en) }))}
            />
          </div>
          <button onClick={() => setDialog({ kind: "course" })} className="flex items-center gap-2 btn-primary text-white px-4 py-2.5 rounded-xl text-sm font-medium">
            <Edit className="w-4 h-4" /> {tx("تعديل البيانات", "Edit details")}
          </button>
        </div>
      </div>

      {/* Course summary */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col md:flex-row">
        <div className="md:w-72 h-44 md:h-auto bg-gray-100 flex-shrink-0">
          {thumb ? (
            <img src={thumb} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-gray-300" />
            </div>
          )}
        </div>
        <div className="p-5 flex-1 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_STYLES[course.status]}`}>
              {tx(STATUS_LABELS[course.status].ar, STATUS_LABELS[course.status].en)}
            </span>
            <span className="text-xs bg-primary-light text-white px-2 py-1 rounded-full">{categoryName(course.category, language)}</span>
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{tx(LEVEL_LABELS[course.level].ar, LEVEL_LABELS[course.level].en)}</span>
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
              {tx(ENROLLMENT_LABELS[course.enrollmentType].ar, ENROLLMENT_LABELS[course.enrollmentType].en)}
              {course.enrollmentType === "PAID" && ` · ${formatPrice(course.salePrice ?? course.originalPrice, course.currency)}`}
            </span>
            {course.translations.map((item) => (
              <span key={item.id} className="text-[10px] uppercase bg-gray-50 border border-gray-200 text-gray-500 px-1.5 py-0.5 rounded">
                {item.locale}
              </span>
            ))}
          </div>
          <h1 className="text-xl font-bold text-gray-900 text-start">{translation?.title}</h1>
          {translation?.description && <p className="text-sm text-gray-600 text-start">{translation.description}</p>}
          <div className="flex flex-wrap gap-5 text-sm text-gray-500">
            <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {course.totalStudentsCount} {tx("طالب", "students")}</span>
            <span className="flex items-center gap-1"><Star className="w-4 h-4" /> {Number(course.avgRating).toFixed(1)} ({course.reviewsCount})</span>
            <span>{course.totalLessonsCount} {tx("درس", "lessons")}</span>
            <span>{course.durationHours} {tx("ساعة", "hours")}</span>
            <span>{tx("الإيراد", "Revenue")}: {formatPrice(course.totalRevenue, course.currency)}</span>
          </div>
        </div>
      </div>

      {/* Curriculum */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">{tx("محتوى الكورس", "Curriculum")}</h2>
          <button
            onClick={() => setDialog({ kind: "section", section: null })}
            className="flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 px-4 py-2 rounded-xl text-sm font-medium text-gray-700"
          >
            <Plus className="w-4 h-4" /> {tx("إضافة قسم", "Add section")}
          </button>
        </div>

        {sections.length === 0 && (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 py-12 text-center text-gray-400 text-sm">
            {tx("لا توجد أقسام بعد. ابدأ بإضافة قسم ثم أضف الدروس بداخله.", "No sections yet. Add a section, then add lessons to it.")}
          </div>
        )}

        {sections.map((section) => {
          const sectionTitle = pickTranslation(section.translations, language)?.title ?? `#${section.order}`;
          const lessons = [...(section.lessons ?? [])].sort((a, b) => a.order - b.order);
          const nextLessonOrder = (lessons[lessons.length - 1]?.order ?? 0) + 1;
          return (
            <div key={section.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-gray-100">
                <span className="text-xs font-semibold text-gray-400">{section.order}.</span>
                <h3 className="font-semibold text-gray-800">{sectionTitle}</h3>
                <span className="text-xs text-gray-400">({lessons.length} {tx("درس", "lessons")})</span>
                <div className="ms-auto flex items-center gap-1">
                  <IconButton title={tx("تعديل القسم", "Edit section")} onClick={() => setDialog({ kind: "section", section })}>
                    <Edit className="w-4 h-4" />
                  </IconButton>
                  <IconButton
                    danger
                    title={tx("حذف القسم", "Delete section")}
                    onClick={() => askDelete(sectionTitle, () => deleteSection.mutate(section.id))}
                  >
                    <Trash2 className="w-4 h-4" />
                  </IconButton>
                </div>
              </div>

              <ul className="divide-y divide-gray-50">
                {lessons.map((lesson) => {
                  const Icon = LESSON_ICONS[lesson.type] ?? PlayCircle;
                  const lessonTitle = pickTranslation(lesson.translations, language)?.title ?? "";
                  return (
                    <li key={lesson.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-800">{lessonTitle}</span>
                      <span className="text-xs text-gray-400">{tx(LESSON_TYPE_LABELS[lesson.type].ar, LESSON_TYPE_LABELS[lesson.type].en)}</span>
                      {lesson.isFreePreview && (
                        <span className="text-[10px] bg-green-50 text-green-700 px-1.5 py-0.5 rounded">{tx("معاينة مجانية", "Free preview")}</span>
                      )}
                      <span className="ms-auto text-xs text-gray-400">{lesson.durationMinutes} {tx("د", "min")}</span>
                      {lesson.contentUrl && (
                        <a href={lesson.contentUrl} target="_blank" rel="noreferrer" className="p-1.5 text-gray-400 hover:text-blue-600" title={tx("فتح المحتوى", "Open content")}>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <IconButton
                        title={tx("تعديل الدرس", "Edit lesson")}
                        onClick={() => setDialog({ kind: "lesson", sectionId: section.id, lesson, nextOrder: nextLessonOrder })}
                      >
                        <Edit className="w-4 h-4" />
                      </IconButton>
                      <IconButton danger title={tx("حذف الدرس", "Delete lesson")} onClick={() => askDelete(lessonTitle, () => deleteLesson.mutate(lesson.id))}>
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-wrap items-center gap-2 px-5 py-3 bg-gray-50/60 rounded-b-2xl">
                <button
                  onClick={() => setDialog({ kind: "lesson", sectionId: section.id, lesson: null, nextOrder: nextLessonOrder })}
                  className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline"
                >
                  <Plus className="w-4 h-4" /> {tx("إضافة درس", "Add lesson")}
                </button>
                <div className="ms-auto flex items-center gap-2">
                  {section.quiz ? (
                    <>
                      <span className="flex items-center gap-1 text-sm text-gray-700">
                        <FileQuestion className="w-4 h-4 text-purple-500" /> {section.quiz.title}
                      </span>
                      <IconButton title={tx("تعديل الاختبار", "Edit quiz")} onClick={() => setDialog({ kind: "quiz", sectionId: section.id, hasQuiz: true })}>
                        <Edit className="w-4 h-4" />
                      </IconButton>
                      <IconButton
                        title={tx("التسليمات", "Submissions")}
                        onClick={() => section.quiz && setDialog({ kind: "submissions", quizId: section.quiz.id, quizTitle: section.quiz.title })}
                      >
                        <ClipboardCheck className="w-4 h-4" />
                      </IconButton>
                      <IconButton
                        danger
                        title={tx("حذف الاختبار", "Delete quiz")}
                        onClick={() => askDelete(section.quiz?.title ?? "", () => deleteQuiz.mutate(section.id))}
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </>
                  ) : (
                    <button
                      onClick={() => setDialog({ kind: "quiz", sectionId: section.id, hasQuiz: false })}
                      className="flex items-center gap-1.5 text-sm text-purple-600 hover:underline"
                    >
                      <FileQuestion className="w-4 h-4" /> {tx("إضافة اختبار للقسم", "Add section quiz")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reviews (read-only) */}
      {course.reviews?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
          <h2 className="text-lg font-bold text-gray-900">{tx("التقييمات", "Reviews")}</h2>
          {course.reviews.map((review) => (
            <div key={review.id} className="border-b border-gray-50 pb-3 last:border-0 text-sm">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-800">{review.student?.name}</span>
                <span className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </span>
                <span className="ms-auto text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</span>
              </div>
              {review.comment && <p className="text-gray-600 mt-1">{review.comment}</p>}
            </div>
          ))}
        </div>
      )}

      {dialog?.kind === "course" && <CourseModal isOpen course={course} onClose={() => setDialog(null)} />}
      {dialog?.kind === "section" && (
        <SectionModal
          courseId={courseId}
          section={dialog.section}
          nextOrder={(sections[sections.length - 1]?.order ?? 0) + 1}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "lesson" && (
        <LessonModal
          courseId={courseId}
          sectionId={dialog.sectionId}
          lesson={dialog.lesson}
          nextOrder={dialog.nextOrder}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "quiz" && (
        <QuizModal courseId={courseId} sectionId={dialog.sectionId} hasQuiz={dialog.hasQuiz} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "submissions" && (
        <QuizSubmissionsModal quizId={dialog.quizId} quizTitle={dialog.quizTitle} onClose={() => setDialog(null)} />
      )}
      {ConfirmDialog}
    </div>
  );
}

function IconButton({
  children,
  onClick,
  title,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-lg transition-colors ${danger ? "text-red-500 hover:bg-red-50" : "text-gray-500 hover:bg-gray-100"}`}
    >
      {children}
    </button>
  );
}
