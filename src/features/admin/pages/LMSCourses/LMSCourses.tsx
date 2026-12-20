import { useEffect, useMemo, useState } from "react";
import { message } from "antd";
import { useSearchParams } from "react-router-dom";
import {
  Archive,
  BookOpen,
  Edit,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Search,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { useLanguage } from "../../../../contexts/LanguageContext";
import { useDebounce } from "../../../../hooks/useDebounce";
import { useConfirm } from "../../../../hooks/useConfirm";
import CourseModal from "../../../../components/modals/CourseModal";
import CustomSelect from "../../../../components/ui/CustomSelect";
import Pagination from "../../../../components/ui/Pagination";
import { TableSkeleton } from "../../../../components/ui/CustomSkeleton";
import { useCategories } from "../../hooks/useCategories";
import { useCourses, useDeleteCourse, useUpdateCourseStatus } from "../../hooks/useCourses";
import {
  COURSE_LEVELS,
  COURSE_STATUSES,
  CourseItem,
  CourseLevel,
  CourseListParams,
  CourseSort,
  CourseStatus,
  ENROLLMENT_TYPES,
  EnrollmentType,
} from "../../../../types/course";
import CourseContentManager from "./components/CourseContentManager";
import ActionsMenu, { ActionItem } from "./components/ActionsMenu";
import {
  ENROLLMENT_LABELS,
  LEVEL_LABELS,
  STATUS_LABELS,
  STATUS_STYLES,
  categoryName,
  courseThumbnail,
  courseTitle,
  formatPrice,
  pickTranslation,
  useTx,
} from "./courseUtils";

const PAGE_SIZE = 12;

const SORT_OPTIONS: { value: CourseSort; ar: string; en: string }[] = [
  { value: "newest", ar: "الأحدث", en: "Newest" },
  { value: "oldest", ar: "الأقدم", en: "Oldest" },
  { value: "students", ar: "الأكثر طلاباً", en: "Most students" },
  { value: "rating", ar: "الأعلى تقييماً", en: "Top rated" },
  { value: "price_asc", ar: "السعر: الأقل", en: "Price: low to high" },
  { value: "price_desc", ar: "السعر: الأعلى", en: "Price: high to low" },
];

export default function LMSCoursesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const managedCourseId = searchParams.get("course");

  if (managedCourseId) {
    return (
      <CourseContentManager
        courseId={managedCourseId}
        onBack={() => {
          searchParams.delete("course");
          setSearchParams(searchParams);
        }}
      />
    );
  }

  return <CoursesList onManage={(id) => setSearchParams({ course: id })} />;
}

function CoursesList({ onManage }: { onManage: (courseId: string) => void }) {
  const { t } = useLanguage();
  const { tx, language, isAr } = useTx();
  const { confirm, ConfirmDialog } = useConfirm();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [categoryId, setCategoryId] = useState<string>();
  const [status, setStatus] = useState<CourseStatus>();
  const [level, setLevel] = useState<CourseLevel>();
  const [enrollmentType, setEnrollmentType] = useState<EnrollmentType>();
  const [sort, setSort] = useState<CourseSort>("newest");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [modalCourse, setModalCourse] = useState<CourseItem | null | undefined>(undefined); // undefined = closed

  useEffect(() => setPage(1), [debouncedSearch, categoryId, status, level, enrollmentType, sort]);

  const params: CourseListParams = {
    search: debouncedSearch.trim() || undefined,
    categoryId,
    status,
    level,
    enrollmentType,
    sort,
    page,
    limit: PAGE_SIZE,
  };

  const { data, isLoading, isFetching } = useCourses(params);
  const { data: categoriesResponse } = useCategories();
  const deleteCourse = useDeleteCourse();
  const updateStatus = useUpdateCourseStatus();

  const courses = data?.data?.courses ?? [];
  const pagination = data?.data?.pagination;

  const categoryOptions = useMemo(
    () =>
      (categoriesResponse?.data?.categories ?? []).map((category) => ({
        value: category.id,
        label: categoryName(category, language) || category.slug,
      })),
    [categoriesResponse, language],
  );

  const enumOptions = <T extends string>(values: T[], labels: Record<T, { ar: string; en: string }>) =>
    values.map((value) => ({ value, label: tx(labels[value].ar, labels[value].en) }));

  const handleDelete = async (course: CourseItem) => {
    const title = courseTitle(course, language);
    const confirmed = await confirm({
      title: tx("حذف الكورس", "Delete course"),
      message: tx(
        `هل أنت متأكد من حذف "${title}"؟ سيتم حذف الأقسام والدروس والاختبارات الخاصة به ولا يمكن التراجع. لو عليه طلاب مسجلين، الأفضل أرشفته بدلاً من حذفه.`,
        `Delete "${title}"? Its sections, lessons and quizzes will be removed and this cannot be undone. If students are enrolled, consider archiving it instead.`,
      ),
      confirmText: tx("حذف", "Delete"),
      cancelText: tx("إلغاء", "Cancel"),
    });
    if (!confirmed) return;
    deleteCourse.mutate(course.id, {
      onSuccess: () => {
        message.success(tx("تم حذف الكورس", "Course deleted"));
        // Step back a page if this was the last course on it.
        if (courses.length === 1 && page > 1) setPage(page - 1);
      },
    });
  };

  const changeStatus = (course: CourseItem, next: CourseStatus) => {
    updateStatus.mutate(
      { id: course.id, status: next },
      { onSuccess: () => message.success(tx("تم تحديث حالة الكورس", "Course status updated")) },
    );
  };

  const isDeleting = (course: CourseItem) => deleteCourse.isPending && deleteCourse.variables === course.id;
  const isBusy = (course: CourseItem) => isDeleting(course) || (updateStatus.isPending && updateStatus.variables?.id === course.id);

  const courseActions = (course: CourseItem): ActionItem[] => {
    const busy = isBusy(course);
    const items: ActionItem[] = [
      { key: "manage", icon: Layers, label: tx("إدارة المحتوى", "Manage content"), onClick: () => onManage(course.id) },
      { key: "edit", icon: Edit, label: tx("تعديل البيانات", "Edit details"), onClick: () => setModalCourse(course) },
      course.status !== "PUBLISHED"
        ? { key: "publish", icon: Eye, label: tx("نشر", "Publish"), onClick: () => changeStatus(course, "PUBLISHED"), disabled: busy, divider: true }
        : { key: "unpublish", icon: EyeOff, label: tx("إلغاء النشر", "Unpublish"), onClick: () => changeStatus(course, "DRAFT"), disabled: busy, divider: true },
    ];
    if (course.status !== "ARCHIVED") {
      items.push({ key: "archive", icon: Archive, label: tx("أرشفة", "Archive"), onClick: () => changeStatus(course, "ARCHIVED"), disabled: busy });
    }
    items.push({
      key: "delete",
      icon: Trash2,
      label: tx("حذف", "Delete"),
      onClick: () => handleDelete(course),
      danger: true,
      divider: true,
      loading: isDeleting(course),
      disabled: busy,
    });
    return items;
  };

  const priceLabel = (course: CourseItem) =>
    course.enrollmentType === "FREE" ? (
      <span className="text-green-600 font-semibold">{tx("مجاني", "Free")}</span>
    ) : (
      <span className="flex items-center gap-1.5">
        <span className="font-semibold text-gray-900">{formatPrice(course.salePrice ?? course.originalPrice, course.currency)}</span>
        {course.salePrice && Number(course.salePrice) < Number(course.originalPrice) && (
          <span className="text-xs text-gray-400 line-through">{formatPrice(course.originalPrice, course.currency)}</span>
        )}
      </span>
    );

  return (
    <div className="space-y-6" dir={isAr ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("courses_title")}</h1>
          <p className="text-gray-500 text-sm mt-1">{t("courses_subtitle")}</p>
        </div>
        <button
          onClick={() => setModalCourse(null)}
          className="flex items-center gap-2 btn-primary text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm text-sm"
        >
          <Plus className="w-4 h-4" />
          {t("courses_add")}
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 space-y-3">
        <div className="relative">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={t("courses_search_placeholder")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full ps-10 pe-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <CustomSelect allowClear value={categoryId} onChange={setCategoryId} options={categoryOptions} placeholder={tx("كل التصنيفات", "All categories")} />
          <CustomSelect allowClear value={status} onChange={setStatus} options={enumOptions(COURSE_STATUSES, STATUS_LABELS)} placeholder={tx("كل الحالات", "All statuses")} />
          <CustomSelect allowClear value={level} onChange={setLevel} options={enumOptions(COURSE_LEVELS, LEVEL_LABELS)} placeholder={tx("كل المستويات", "All levels")} />
          <CustomSelect
            allowClear
            value={enrollmentType}
            onChange={setEnrollmentType}
            options={enumOptions(ENROLLMENT_TYPES, ENROLLMENT_LABELS)}
            placeholder={tx("مجاني ومدفوع", "Free & paid")}
          />
          <CustomSelect value={sort} onChange={setSort} options={SORT_OPTIONS.map((option) => ({ value: option.value, label: tx(option.ar, option.en) }))} />
        </div>
      </div>

      {/* Results bar */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {tx("عدد الكورسات:", "Total courses:")} {pagination?.totalItems ?? 0}
          {isFetching && !isLoading && <span className="ms-2 text-gray-400">…</span>}
        </p>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(["grid", "list"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === mode ? "bg-white shadow-sm text-gray-800" : "text-gray-500"}`}
            >
              {t(mode)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : courses.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">{t("courses_empty")}</p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {courses.map((course) => {
            const thumb = courseThumbnail(course);
            const description = pickTranslation(course.translations, language)?.description;
            return (
              <div
                key={course.id}
                className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all group flex flex-col ${isDeleting(course) ? "opacity-50 pointer-events-none" : ""}`}
              >
                <div className="relative h-44 overflow-hidden bg-gray-100 cursor-pointer" onClick={() => onManage(course.id)}>
                  <CourseThumb src={thumb} alt={courseTitle(course, language)} />
                  <span className={`absolute top-3 end-3 text-xs px-2 py-1 rounded-full font-medium ${STATUS_STYLES[course.status]}`}>
                    {tx(STATUS_LABELS[course.status].ar, STATUS_LABELS[course.status].en)}
                  </span>
                  <div className="absolute top-3 start-3" onClick={(event) => event.stopPropagation()}>
                    <ActionsMenu items={courseActions(course)} isRtl={isAr} variant="overlay" label={tx("خيارات", "Options")} />
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-xs bg-primary-light text-white px-2 py-1 rounded-full font-medium">{categoryName(course.category, language)}</span>
                    <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">
                      {tx(LEVEL_LABELS[course.level].ar, LEVEL_LABELS[course.level].en)}
                    </span>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1 text-start">{courseTitle(course, language)}</h3>
                  {description && <p className="text-xs text-gray-500 line-clamp-2 text-start mb-3">{description}</p>}
                  <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    {priceLabel(course)}
                    <span className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{course.totalStudentsCount}</span>
                      <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5" />{Number(course.avgRating).toFixed(1)}</span>
                      <span>{course.totalLessonsCount} {tx("درس", "lessons")}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr className="text-start text-xs font-semibold text-gray-600">
                <th className="text-start px-4 py-3">{t("courses_table_course")}</th>
                <th className="text-start px-4 py-3">{tx("التصنيف", "Category")}</th>
                <th className="text-start px-4 py-3">{tx("الحالة", "Status")}</th>
                <th className="text-start px-4 py-3">{tx("السعر", "Price")}</th>
                <th className="text-start px-4 py-3">{tx("الطلاب", "Students")}</th>
                <th className="text-start px-4 py-3">{tx("الدروس", "Lessons")}</th>
                <th className="text-start px-4 py-3">{t("courses_table_actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {courses.map((course) => {
                const thumb = courseThumbnail(course);
                return (
                  <tr key={course.id} className={`hover:bg-gray-50 transition-colors text-sm ${isDeleting(course) ? "opacity-50 pointer-events-none" : ""}`}>
                    <td className="px-4 py-3">
                      <button className="flex items-center gap-3 text-start" onClick={() => onManage(course.id)}>
                        {thumb ? (
                          <img src={thumb} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary-light flex items-center justify-center flex-shrink-0">
                            <BookOpen className="w-5 h-5 text-primary" />
                          </div>
                        )}
                        <span className="font-medium text-gray-900">{courseTitle(course, language)}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{categoryName(course.category, language)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_STYLES[course.status]}`}>
                        {tx(STATUS_LABELS[course.status].ar, STATUS_LABELS[course.status].en)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{priceLabel(course)}</td>
                    <td className="px-4 py-3 text-gray-600">{course.totalStudentsCount}</td>
                    <td className="px-4 py-3 text-gray-600">{course.totalLessonsCount}</td>
                    <td className="px-4 py-3">
                      <ActionsMenu items={courseActions(course)} isRtl={isAr} label={tx("خيارات", "Options")} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          itemsPerPage={pagination.limit}
          onPageChange={setPage}
        />
      )}

      <CourseModal isOpen={modalCourse !== undefined} course={modalCourse} onClose={() => setModalCourse(undefined)} />
      {ConfirmDialog}
    </div>
  );
}


/** Card thumbnail that falls back to a placeholder when the image is missing or fails to load. */
function CourseThumb({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-200">
        <BookOpen className="w-12 h-12 text-gray-400" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
    />
  );
}
