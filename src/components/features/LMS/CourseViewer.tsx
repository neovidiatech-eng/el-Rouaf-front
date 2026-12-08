import { ArrowRight, BookOpen, PlayCircle, Tag } from "lucide-react";
import { CourseItem } from "../../../types/course";
import { useLanguage } from "../../../contexts/LanguageContext";
import { baseURL } from "../../../consts";
import { useCourseById } from "../../../features/admin/hooks/useCourses";

interface Props {
  course: CourseItem;
  onBack: () => void;
}

function normalizeVideoUrl(url: string) {
  if (!url) return "";

  const driveMatch = url.match(/(?:drive\.google\.com\/file\/d\/|drive\.google\.com\/open\?id=)([a-zA-Z0-9_-]+)/);
  if (driveMatch) return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;

  const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
  if (youtubeMatch) return `https://www.youtube.com/embed/${youtubeMatch[1]}`;

  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;

  return url.startsWith("http") ? url : `${baseURL}/${url}`;
}

export default function CourseViewer({ course: initialCourse, onBack }: Props) {
  const { data: fetchedCourse } = useCourseById(initialCourse.id);
  const course = fetchedCourse
    ? {
        ...initialCourse,
        ...fetchedCourse,
        translations: fetchedCourse.translations?.length ? fetchedCourse.translations : initialCourse.translations,
        category: fetchedCourse.category || initialCourse.category,
        sections: fetchedCourse.sections || initialCourse.sections,
      }
    : initialCourse;
  const { language } = useLanguage();
  const translations = Array.isArray(course.translations) ? course.translations : [];
  const categoryTranslations = Array.isArray(course.category?.translations) ? course.category.translations : [];
  const sections = Array.isArray(course.sections) ? course.sections : [];
  const translation = translations.find((item) => item.locale === language)
    || translations.find((item) => item.locale === "en")
    || translations[0];
  const categoryName = categoryTranslations.find((item) => item.locale === language)?.name
    || categoryTranslations[0]?.name
    || "";
  const lessons = sections.flatMap((section) =>
    section.lessons.map((lesson) => ({ section, lesson })),
  );
  const videoUrl = course.previewVideoUrl || lessons[0]?.lesson.contentUrl || "";
  const finalVideoUrl = normalizeVideoUrl(videoUrl);
  const thumbnail = course.thumbnail
    ? course.thumbnail.startsWith("http") ? course.thumbnail : `${baseURL}/${course.thumbnail}`
    : undefined;
  const isEmbed = /drive\.google\.com|youtube\.com|vimeo\.com/.test(finalVideoUrl);

  return (
    <div className="space-y-6" dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm transition-all hover:border-gray-300 hover:text-gray-900"
        >
          <ArrowRight className="h-4 w-4" />
          {language === "ar" ? "رجوع للكورسات" : "Back to courses"}
        </button>
        <div className="flex items-center gap-2">
          <Tag className="h-3.5 w-3.5 text-gray-400" />
          <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-blue-600">{categoryName}</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl bg-black shadow-lg">
        {videoUrl ? (
          isEmbed ? (
            <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
              <iframe
                src={finalVideoUrl}
                title={translation?.title || "Course video"}
                className="absolute inset-0 h-full w-full"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            </div>
          ) : (
            <video controls className="max-h-[500px] w-full object-contain" poster={thumbnail}>
              <source src={finalVideoUrl} />
              {language === "ar" ? "المتصفح لا يدعم تشغيل الفيديو." : "Your browser does not support video."}
            </video>
          )
        ) : thumbnail ? (
          <img src={thumbnail} alt={translation?.title || "Course"} className="max-h-[500px] w-full object-cover" />
        ) : (
          <div className="flex h-64 items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800">
            <BookOpen className="h-14 w-14 text-gray-600" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h1 className="mb-3 text-start text-2xl font-bold text-gray-900">{translation?.title}</h1>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-blue-600">{categoryName}</span>
              <span className="text-xs text-gray-400">{course.durationHours} {language === "ar" ? "ساعة" : "hours"}</span>
            </div>
            {translation?.description ? (
              <p className="text-start text-sm leading-relaxed text-gray-600">{translation.description}</p>
            ) : (
              <p className="text-start text-sm text-gray-400">{language === "ar" ? "لا يوجد وصف لهذا الكورس" : "No course description"}</p>
            )}
          </div>
        </div>

        <aside className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center justify-between text-sm font-semibold text-gray-700">
            <span>{language === "ar" ? "محتوى الكورس" : "Course content"}</span>
            <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-bold text-blue-600">{lessons.length}</span>
          </h2>
          {lessons.length ? (
            <div className="space-y-3">
              {sections.map((section) => {
                const sectionTitle = section.translations.find((item) => item.locale === language)?.title
                  || section.translations[0]?.title;
                return (
                  <div key={section.id}>
                    <h3 className="mb-2 text-xs font-semibold text-gray-500">{sectionTitle}</h3>
                    <ul className="space-y-2">
                      {section.lessons.map((lesson) => {
                        const lessonTranslation = lesson.translations.find((item) => item.locale === language)
                          || lesson.translations[0];
                        return (
                          <li key={lesson.id}>
                            <a href={normalizeVideoUrl(lesson.contentUrl ?? "")} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-gray-700 hover:text-blue-600">
                              <PlayCircle className="h-4 w-4 shrink-0" />
                              <span>{lessonTranslation?.title}</span>
                              <span className="ms-auto text-xs text-gray-400">{lesson.durationMinutes} {language === "ar" ? "د" : "min"}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-gray-400">{language === "ar" ? "لا توجد دروس مضافة" : "No lessons available"}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
