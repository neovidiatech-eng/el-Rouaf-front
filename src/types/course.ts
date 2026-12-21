// Types for the LMS courses API (see /api-docs: "Courses - Dashboard", "Course-orders", "Categories").
// Response shapes were verified against the live API where data existed; quiz and submission
// shapes are not documented in Swagger and are typed loosely (see docs/backend-notes-courses.md).

export type Locale = "ar" | "en" | "fr";
export const LOCALES: Locale[] = ["ar", "en", "fr"];

export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";
export const COURSE_LEVELS: CourseLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"];

export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED" | "SCHEDULED";
export const COURSE_STATUSES: CourseStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED", "SCHEDULED"];

export type EnrollmentType = "PAID" | "FREE";
export const ENROLLMENT_TYPES: EnrollmentType[] = ["PAID", "FREE"];

export type LessonType = "VIDEO" | "PDF" | "TEXT" | "QUIZ";
export const LESSON_TYPES: LessonType[] = ["VIDEO", "PDF", "TEXT", "QUIZ"];

export type QuestionType = "MCQ" | "TRUE_FALSE" | "WRITTEN";
export const QUESTION_TYPES: QuestionType[] = ["MCQ", "TRUE_FALSE", "WRITTEN"];

export type CourseSort = "newest" | "oldest" | "price_asc" | "price_desc" | "rating" | "students";

export interface ApiEnvelope<T> {
  message: string;
  status: number;
  lang: string;
  data: T;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
}

// ---------- Course ----------

export interface CoursesData {
  type: string;
  courses: CourseItem[];
  pagination: Pagination;
}

export type CoursesResponse = ApiEnvelope<CoursesData>;

export interface CourseItem {
  id: string;
  thumbnail: string | null;
  previewVideoUrl: string | null;
  provider: string;
  level: CourseLevel;
  status: CourseStatus;
  enrollmentType: EnrollmentType;
  language: string;
  originalPrice: string;
  salePrice: string | null;
  currency: string;
  durationHours: number;
  totalLessonsCount: number;
  totalStudentsCount: number;
  totalRevenue: string;
  avgRating: string;
  reviewsCount: number;
  completionRate: string;
  tags: string[];
  hasCertificate: boolean;
  scheduledAt: string | null;
  categoryId: string;
  subjectId: string | null;
  instructorId: string | null;
  createdAt: string;
  updatedAt: string;
  translations: CourseTranslation[];
  category: CourseCategory;
  subject: Subject | null;
  sections: CourseSection[];
  reviews: CourseReview[];
  type: string;
}

export interface CourseTranslation {
  id: string;
  courseId: string;
  locale: string;
  title: string;
  description: string | null;
  whatYouWillLearn: string[];
  requirements: string[];
}

export interface CourseCategory {
  id: string;
  slug: string;
  translations: CategoryTranslation[];
}

export interface CategoryTranslation {
  id: string;
  categoryId: string;
  locale: string;
  name: string;
  description: string;
}

export interface Subject {
  id: string;
  name_en: string;
  name_ar: string;
  color: string;
}

export interface CourseSection {
  id: string;
  order: number;
  courseId: string;
  createdAt: string;
  updatedAt: string;
  translations: SectionTranslation[];
  quiz: SectionQuiz | null;
  lessons: CourseLesson[];
}

export interface SectionTranslation {
  id: string;
  sectionId: string;
  locale: string;
  title: string;
}

export interface CourseLesson {
  id: string;
  durationMinutes: number;
  type: LessonType;
  contentUrl: string | null;
  isFreePreview: boolean;
  order: number;
  sectionId: string;
  createdAt: string;
  updatedAt: string;
  translations: LessonTranslation[];
}

export interface LessonTranslation {
  id: string;
  lessonId: string;
  locale: string;
  title: string;
  description: string | null;
}

export interface CourseReview {
  id: string;
  rating: number;
  comment: string;
  isHidden: boolean;
  studentId: string;
  courseId: string;
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    name: string;
    email: string;
  };
}

// ---------- Course payloads ----------

export interface CourseTranslationInput {
  locale: Locale;
  title: string;
  description: string;
  whatYouWillLearn: string[];
  requirements: string[];
}

export interface CoursePayload {
  categoryId: string;
  subjectId?: string | null;
  level: CourseLevel;
  status: CourseStatus;
  enrollmentType: EnrollmentType;
  language: string;
  originalPrice: number;
  salePrice?: number | null;
  currency: string;
  durationHours?: number;
  hasCertificate: boolean;
  tags: string[];
  scheduledAt?: string | null;
  translations: CourseTranslationInput[];
}

export interface CourseFiles {
  thumbnail?: File | null;
  previewVideo?: File | null;
}

export interface CourseListParams {
  search?: string;
  categoryId?: string;
  subjectId?: string;
  level?: CourseLevel;
  status?: CourseStatus;
  enrollmentType?: EnrollmentType;
  language?: string;
  mine?: boolean;
  page?: number;
  limit?: number;
  sort?: CourseSort;
}

export interface TitleTranslationInput {
  locale: Locale;
  title: string;
}

export interface SectionPayload {
  order?: number;
  translations: TitleTranslationInput[];
}

export interface LessonTranslationInput {
  locale: Locale;
  title: string;
  description?: string | null;
}

export interface LessonPayload {
  order?: number;
  durationMinutes?: number;
  type: LessonType;
  contentUrl?: string | null;
  isFreePreview: boolean;
  translations: LessonTranslationInput[];
}

// ---------- Quiz ----------

export interface QuizOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  text: string;
  options?: QuizOption[];
}

export interface SectionQuiz {
  id: string;
  title: string;
  description?: string | null;
  duration: number;
  passingScore: number;
  sectionId?: string;
  questions?: QuizQuestion[];
}

export interface QuizQuestionInput {
  type: QuestionType;
  text: string;
  options?: { text: string; isCorrect: boolean }[];
}

export interface CreateQuizPayload {
  title: string;
  description?: string | null;
  duration: number;
  passingScore: number;
  questions: QuizQuestionInput[];
}

export type UpdateQuizPayload = Partial<Omit<CreateQuizPayload, "questions">>;

export interface UpdateQuestionPayload {
  text?: string;
  correctOptionId?: string;
}

export interface QuizSubmissionOption {
  id: string;
  text?: string;
  isCorrect?: boolean;
  order?: number;
}

export interface QuizSubmissionAnswer {
  id: string;
  questionId: string;
  question?: { text?: string; type?: QuestionType; marks?: number; options?: QuizSubmissionOption[] };
  selectedOptionId?: string | null;
  selectedOption?: { id?: string; text?: string; isCorrect?: boolean } | null;
  writtenAnswer?: string | null;
  isCorrect?: boolean | null;
  feedback?: string | null;
}

export interface QuizSubmission {
  id: string;
  quizId?: string;
  studentId?: string;
  score?: number | null;
  totalQuestions?: number;
  correctCount?: number;
  earnedMarks?: number;
  totalMarks?: number;
  percentage?: number;
  status?: string;
  passed?: boolean | null;
  createdAt?: string;
  submittedAt?: string;
  gradedAt?: string | null;
  student?: { id: string; name?: string; email?: string };
  user?: { id: string; name?: string; email?: string };
  answers?: QuizSubmissionAnswer[];
}

export interface GradePayload {
  grades: { answerId: string; isCorrect: boolean; feedback?: string | null }[];
}

// ---------- Course orders ----------

export type CourseOrderStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export const COURSE_ORDER_STATUSES: CourseOrderStatus[] = ["PENDING", "APPROVED", "REJECTED", "CANCELLED"];

export interface CourseOrderItem {
  id: string;
  orderId: string;
  courseId: string;
  price: string;
}

export interface CourseOrder {
  id: string;
  userId: string;
  status: CourseOrderStatus;
  subtotal: string;
  discount: string;
  total: string;
  currency: string;
  couponId: string | null;
  couponCode: string | null;
  paymentMethod: string | null;
  receiptUrl: string | null;
  bankReference: string | null;
  notes: string | null;
  adminNotes: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: CourseOrderItem[];
  user: { id: string; name: string; email: string };
}

export interface CourseOrdersData {
  orders: CourseOrder[];
  // Note: this endpoint returns { page, limit, total } instead of the shared Pagination shape.
  pagination: { page: number; limit: number; total: number };
}

export type CourseOrdersResponse = ApiEnvelope<CourseOrdersData>;
