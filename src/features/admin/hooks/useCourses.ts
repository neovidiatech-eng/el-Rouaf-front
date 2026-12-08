import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCourse,
  createLesson,
  createSection,
  createSectionQuiz,
  deleteCourse,
  deleteLesson,
  deleteSection,
  deleteSectionQuiz,
  getCourseById,
  getCourses,
  getQuizSubmission,
  getQuizSubmissions,
  getSectionQuiz,
  gradeQuizSubmission,
  updateCourse,
  updateCourseStatus,
  updateLesson,
  updateQuizQuestion,
  updateSection,
  updateSectionQuiz,
} from "../services/Course";
import { CourseListParams } from "../../../types/course";

export const courseKeys = {
  all: ["courses"] as const,
  list: (params?: CourseListParams) => ["courses", params ?? {}] as const,
  detail: (id: string) => ["courseById", id] as const,
  quiz: (sectionId: string) => ["sectionQuiz", sectionId] as const,
  submissions: (quizId: string) => ["quizSubmissions", quizId] as const,
  submission: (quizId: string, submissionId: string) => ["quizSubmission", quizId, submissionId] as const,
};

// ---------- Courses ----------

export const useCourses = (params?: CourseListParams) =>
  useQuery({
    queryKey: courseKeys.list(params),
    queryFn: () => getCourses(params),
    placeholderData: keepPreviousData,
  });

export const useCourseById = (courseId: string) =>
  useQuery({
    queryKey: courseKeys.detail(courseId),
    queryFn: () => getCourseById(courseId),
    enabled: Boolean(courseId),
  });

export const useCreateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCourse,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: courseKeys.all }),
  });
};

export const useUpdateCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCourse,
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.all });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(variables.id) });
    },
  });
};

export const useUpdateCourseStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCourseStatus,
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.all });
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(variables.id) });
    },
  });
};

export const useDeleteCourse = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteCourse,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: courseKeys.all }),
  });
};

// ---------- Course content (sections, lessons, quizzes) ----------

/** Every content change refreshes the course detail (which embeds sections, lessons and quizzes). */
const useContentMutation = <TVariables>(courseId: string, mutationFn: (variables: TVariables) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.all });
      queryClient.invalidateQueries({ queryKey: ["sectionQuiz"] });
    },
  });
};

export const useCreateSection = (courseId: string) => useContentMutation(courseId, createSection);
export const useUpdateSection = (courseId: string) => useContentMutation(courseId, updateSection);
export const useDeleteSection = (courseId: string) => useContentMutation(courseId, deleteSection);

export const useCreateLesson = (courseId: string) => useContentMutation(courseId, createLesson);
export const useUpdateLesson = (courseId: string) => useContentMutation(courseId, updateLesson);
export const useDeleteLesson = (courseId: string) => useContentMutation(courseId, deleteLesson);

export const useCreateSectionQuiz = (courseId: string) => useContentMutation(courseId, createSectionQuiz);
export const useUpdateSectionQuiz = (courseId: string) => useContentMutation(courseId, updateSectionQuiz);
export const useDeleteSectionQuiz = (courseId: string) => useContentMutation(courseId, deleteSectionQuiz);
export const useUpdateQuizQuestion = (courseId: string) => useContentMutation(courseId, updateQuizQuestion);

export const useSectionQuiz = (sectionId: string, enabled = true) =>
  useQuery({
    queryKey: courseKeys.quiz(sectionId),
    queryFn: () => getSectionQuiz(sectionId),
    enabled: Boolean(sectionId) && enabled,
  });

// ---------- Quiz submissions ----------

export const useQuizSubmissions = (quizId: string) =>
  useQuery({
    queryKey: courseKeys.submissions(quizId),
    queryFn: () => getQuizSubmissions(quizId),
    enabled: Boolean(quizId),
  });

export const useQuizSubmission = (quizId: string, submissionId: string) =>
  useQuery({
    queryKey: courseKeys.submission(quizId, submissionId),
    queryFn: () => getQuizSubmission({ quizId, submissionId }),
    enabled: Boolean(quizId && submissionId),
  });

export const useGradeQuizSubmission = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: gradeQuizSubmission,
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: courseKeys.submissions(variables.quizId) });
      queryClient.invalidateQueries({ queryKey: courseKeys.submission(variables.quizId, variables.submissionId) });
    },
  });
};
