import axios from "axios";
import api from "../../../lib/axios";
import {
  ApiEnvelope,
  CourseFiles,
  CourseItem,
  CourseListParams,
  CoursePayload,
  CoursesResponse,
  CourseStatus,
  CreateQuizPayload,
  GradePayload,
  LessonPayload,
  QuizSubmission,
  SectionPayload,
  SectionQuiz,
  UpdateQuestionPayload,
  UpdateQuizPayload,
} from "../../../types/course";

// Endpoints: "Courses - Dashboard (Admin & Instructor)" and
// "Courses - Dashboard Quizzes (Admin & Instructor)" in /api-docs.

/** Reads `data.<key>` from the API envelope, falling back to `data` itself. */
const unwrap = <T>(body: unknown, key: string): T => {
  const data = (body as ApiEnvelope<Record<string, unknown>> | undefined)?.data;
  if (data && typeof data === "object" && key in data) return data[key] as T;
  return data as T;
};

const cleanParams = (params: CourseListParams = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== "" && value !== null),
  );

// ---------- Courses ----------

export const getCourses = async (params?: CourseListParams): Promise<CoursesResponse> => {
  const response = await api.get<CoursesResponse>("/courses", { params: cleanParams(params) });
  return response.data;
};

export const getCourseById = async (courseId: string): Promise<CourseItem> => {
  const response = await api.get(`/courses/${courseId}`);
  return unwrap<CourseItem>(response.data, "course");
};

/**
 * Multipart body for create/update when files are attached. Arrays and objects are sent
 * as JSON strings, which the API's Joi schemas accept (`anyOf: [array, string]`).
 */
const toFormData = (payload: Partial<CoursePayload>, files: CourseFiles = {}) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    // multipart cannot carry null; clearing a value is done through a JSON request instead.
    if (value === undefined || value === null) return;
    formData.append(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  });
  if (files.thumbnail) formData.append("thumbnail", files.thumbnail);
  if (files.previewVideo) formData.append("previewVideo", files.previewVideo);
  return formData;
};

const hasFiles = (files?: CourseFiles) => Boolean(files?.thumbnail || files?.previewVideo);

export const createCourse = async ({ payload, files }: { payload: CoursePayload; files?: CourseFiles }) => {
  const body = hasFiles(files) ? toFormData(payload, files) : payload;
  const response = await api.post("/courses", body);
  return unwrap<CourseItem>(response.data, "course");
};

/**
 * Fields go as JSON (so nullable fields such as salePrice can be cleared); new files, if any,
 * follow in a second multipart PATCH that carries only the files.
 */
export const updateCourse = async ({
  id,
  payload,
  files,
}: {
  id: string;
  payload: Partial<CoursePayload>;
  files?: CourseFiles;
}) => {
  const response = await api.patch(`/courses/${id}`, payload);
  if (hasFiles(files)) {
    await api.patch(`/courses/${id}`, toFormData({}, files));
  }
  return unwrap<CourseItem>(response.data, "course");
};

export const updateCourseStatus = async ({ id, status }: { id: string; status: CourseStatus }) => {
  const response = await api.patch(`/courses/${id}/status`, { status });
  return response.data;
};

export const deleteCourse = async (id: string) => {
  const response = await api.delete(`/courses/${id}`);
  return response.data;
};

// ---------- Sections ----------

export const createSection = async ({ courseId, payload }: { courseId: string; payload: SectionPayload }) => {
  const response = await api.post(`/courses/${courseId}/sections`, payload);
  return response.data;
};

export const updateSection = async ({ sectionId, payload }: { sectionId: string; payload: Partial<SectionPayload> }) => {
  const response = await api.patch(`/courses/sections/${sectionId}`, payload);
  return response.data;
};

export const deleteSection = async (sectionId: string) => {
  const response = await api.delete(`/courses/sections/${sectionId}`);
  return response.data;
};

// ---------- Lessons ----------

export const createLesson = async ({ sectionId, payload }: { sectionId: string; payload: LessonPayload }) => {
  const response = await api.post(`/courses/sections/${sectionId}/lessons`, payload);
  return response.data;
};

export const updateLesson = async ({ lessonId, payload }: { lessonId: string; payload: Partial<LessonPayload> }) => {
  const response = await api.patch(`/courses/lessons/${lessonId}`, payload);
  return response.data;
};

export const deleteLesson = async (lessonId: string) => {
  const response = await api.delete(`/courses/lessons/${lessonId}`);
  return response.data;
};

// ---------- Section quiz ----------

/** Returns null when the section has no quiz (the API answers 404). */
export const getSectionQuiz = async (sectionId: string): Promise<SectionQuiz | null> => {
  try {
    const response = await api.get(`/courses/sections/${sectionId}/quiz`, { skipErrorToast: true });
    return unwrap<SectionQuiz>(response.data, "quiz");
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
};

export const createSectionQuiz = async ({ sectionId, payload }: { sectionId: string; payload: CreateQuizPayload }) => {
  const response = await api.post(`/courses/sections/${sectionId}/quiz`, payload);
  return response.data;
};

export const updateSectionQuiz = async ({ sectionId, payload }: { sectionId: string; payload: UpdateQuizPayload }) => {
  const response = await api.patch(`/courses/sections/${sectionId}/quiz`, payload);
  return response.data;
};

export const deleteSectionQuiz = async (sectionId: string) => {
  const response = await api.delete(`/courses/sections/${sectionId}/quiz`);
  return response.data;
};

export const updateQuizQuestion = async ({
  sectionId,
  questionId,
  payload,
}: {
  sectionId: string;
  questionId: string;
  payload: UpdateQuestionPayload;
}) => {
  const response = await api.patch(`/courses/sections/${sectionId}/quiz/questions/${questionId}`, payload);
  return response.data;
};

// ---------- Quiz submissions ----------

export const getQuizSubmissions = async (quizId: string): Promise<QuizSubmission[]> => {
  const response = await api.get(`/courses/quiz/${quizId}/submissions`);
  const data = unwrap<QuizSubmission[] | { items?: QuizSubmission[] }>(response.data, "submissions");
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
};

export const getQuizSubmission = async ({ quizId, submissionId }: { quizId: string; submissionId: string }) => {
  const response = await api.get(`/courses/quiz/${quizId}/submissions/${submissionId}`);
  return unwrap<QuizSubmission>(response.data, "submission");
};

export const gradeQuizSubmission = async ({
  quizId,
  submissionId,
  payload,
}: {
  quizId: string;
  submissionId: string;
  payload: GradePayload;
}) => {
  const response = await api.patch(`/courses/quiz/${quizId}/submissions/${submissionId}/grade`, payload);
  return response.data;
};
