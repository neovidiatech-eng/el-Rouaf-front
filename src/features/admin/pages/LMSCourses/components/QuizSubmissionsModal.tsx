import { useEffect, useState } from "react";
import { message } from "antd";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { QuizSubmission } from "../../../../../types/course";
import { useGradeQuizSubmission, useQuizSubmission, useQuizSubmissions } from "../../../hooks/useCourses";
import { inputClass, useTx } from "../courseUtils";
import ModalShell from "./ModalShell";

interface Props {
  quizId: string;
  quizTitle: string;
  onClose: () => void;
}

const studentName = (submission: QuizSubmission) =>
  submission.student?.name ?? submission.user?.name ?? submission.student?.email ?? submission.user?.email ?? submission.id.slice(0, 8);

const formatDate = (value?: string) => (value ? new Date(value).toLocaleString() : "");
const submissionScore = (submission: QuizSubmission) =>
  submission.earnedMarks != null && submission.totalMarks != null
    ? `${submission.earnedMarks}/${submission.totalMarks}${submission.percentage != null ? ` (${submission.percentage}%)` : ""}`
    : submission.percentage != null
      ? `${submission.percentage}%`
      : (submission.score ?? "—");

export default function QuizSubmissionsModal({ quizId, quizTitle, onClose }: Props) {
  const { tx, isAr } = useTx();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: submissions = [], isLoading } = useQuizSubmissions(quizId);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <ModalShell title={`${tx("تسليمات", "Submissions")}: ${quizTitle}`} onClose={onClose} size="lg">
      {selectedId ? (
        <div className="space-y-4">
          <button onClick={() => setSelectedId(null)} className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
            <BackIcon className="w-4 h-4" /> {tx("رجوع للقائمة", "Back to list")}
          </button>
          <SubmissionDetails quizId={quizId} submissionId={selectedId} />
        </div>
      ) : isLoading ? (
        <p className="text-sm text-gray-400">{tx("جاري التحميل...", "Loading...")}</p>
      ) : submissions.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">{tx("لا توجد تسليمات بعد", "No submissions yet")}</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-600">
            <tr>
              <th className="text-start px-3 py-2">{tx("الطالب", "Student")}</th>
              <th className="text-start px-3 py-2">{tx("الدرجة", "Score")}</th>
              <th className="text-start px-3 py-2">{tx("الحالة", "Status")}</th>
              <th className="text-start px-3 py-2">{tx("التاريخ", "Date")}</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {submissions.map((submission) => (
              <tr key={submission.id}>
                <td className="px-3 py-2">{studentName(submission)}</td>
                <td className="px-3 py-2">{submissionScore(submission)}</td>
                <td className="px-3 py-2">{submission.status ?? (submission.passed ? tx("ناجح", "Passed") : "")}</td>
                <td className="px-3 py-2 text-gray-500">{formatDate(submission.submittedAt ?? submission.createdAt)}</td>
                <td className="px-3 py-2 text-end">
                  <button onClick={() => setSelectedId(submission.id)} className="text-xs text-blue-600 hover:underline">
                    {tx("عرض وتصحيح", "View & grade")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ModalShell>
  );
}

type Grade = { isCorrect: boolean | null; feedback: string };

function SubmissionDetails({ quizId, submissionId }: { quizId: string; submissionId: string }) {
  const { tx } = useTx();
  const { data: submission, isLoading } = useQuizSubmission(quizId, submissionId);
  const gradeSubmission = useGradeQuizSubmission();
  const [grades, setGrades] = useState<Record<string, Grade>>({});

  useEffect(() => {
    if (!submission?.answers) return;
    setGrades(
      Object.fromEntries(
        submission.answers.map((answer) => [answer.id, { isCorrect: answer.isCorrect ?? null, feedback: answer.feedback ?? "" }]),
      ),
    );
  }, [submission]);

  if (isLoading || !submission) return <p className="text-sm text-gray-400">{tx("جاري التحميل...", "Loading...")}</p>;

  const answers = submission.answers ?? [];
  const writtenAnswers = answers.filter((answer) => answer.question?.type === "WRITTEN" || answer.writtenAnswer);
  const resultSummary =
    submission.earnedMarks != null && submission.totalMarks != null
      ? `${submission.earnedMarks}/${submission.totalMarks}${submission.percentage != null ? ` (${submission.percentage}%)` : ""}`
      : submissionScore(submission);

  const save = () => {
    const payload = Object.entries(grades)
      .filter(([answerId, grade]) => grade.isCorrect !== null && writtenAnswers.some((answer) => answer.id === answerId))
      .map(([answerId, grade]) => ({ answerId, isCorrect: grade.isCorrect as boolean, feedback: grade.feedback.trim() || null }));
    if (!payload.length) return message.warning(tx("حدد صح أو خطأ لإجابة واحدة على الأقل", "Mark at least one answer"));
    gradeSubmission.mutate(
      { quizId, submissionId, payload: { grades: payload } },
      { onSuccess: () => message.success(tx("تم حفظ التصحيح", "Grades saved")) },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div>
          <p className="font-semibold text-gray-800">{studentName(submission)}</p>
          {submission.student?.email && <p className="text-xs text-gray-500">{submission.student.email}</p>}
        </div>
        <div className="text-end text-gray-500">
          <p>{tx("الدرجة", "Score")}: {resultSummary}</p>
          {submission.correctCount != null && submission.totalQuestions != null && (
            <p className="text-xs">{tx("الإجابات الصحيحة", "Correct answers")}: {submission.correctCount}/{submission.totalQuestions}</p>
          )}
          {submission.status && <p className="text-xs">{submission.status}</p>}
        </div>
      </div>
      {answers.map((answer, index) => {
        const isWritten = answer.question?.type === "WRITTEN" || Boolean(answer.writtenAnswer);
        const grade = grades[answer.id];
        return (
          <div key={answer.id} className="border border-gray-100 rounded-xl p-3 space-y-2 text-sm">
            <p className="font-medium text-gray-800">
              {index + 1}. {answer.question?.text ?? answer.questionId}
            </p>
            {answer.question?.marks != null && <p className="text-xs text-gray-400">{tx("الدرجة", "Marks")}: {answer.question.marks}</p>}
            <p className="text-gray-600 bg-gray-50 rounded-lg p-2 whitespace-pre-wrap">
              {answer.writtenAnswer ?? answer.selectedOption?.text ?? answer.selectedOptionId ?? "—"}
            </p>
            {!isWritten && answer.isCorrect === false && (
              <p className="text-xs text-green-700">
                {tx("الإجابة الصحيحة", "Correct answer")}: {answer.question?.options?.find((option) => option.isCorrect)?.text ?? "—"}
              </p>
            )}
            {isWritten ? (
              <div className="space-y-2">
                <div className="flex gap-2">
                  {[true, false].map((value) => (
                    <button
                      key={String(value)}
                      type="button"
                      onClick={() => setGrades((current) => ({ ...current, [answer.id]: { ...current[answer.id], isCorrect: value } }))}
                      className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs border ${
                        grade?.isCorrect === value
                          ? value
                            ? "bg-green-50 border-green-400 text-green-700"
                            : "bg-red-50 border-red-400 text-red-700"
                          : "border-gray-200 text-gray-500"
                      }`}
                    >
                      {value ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      {value ? tx("صحيحة", "Correct") : tx("خاطئة", "Wrong")}
                    </button>
                  ))}
                </div>
                <input
                  value={grade?.feedback ?? ""}
                  onChange={(event) => setGrades((current) => ({ ...current, [answer.id]: { ...current[answer.id], feedback: event.target.value } }))}
                  placeholder={tx("ملاحظات للطالب (اختياري)", "Feedback (optional)")}
                  className={inputClass()}
                />
              </div>
            ) : (
              answer.isCorrect !== undefined &&
              answer.isCorrect !== null && (
                <span className={`text-xs ${answer.isCorrect ? "text-green-600" : "text-red-600"}`}>
                  {answer.isCorrect ? tx("صحيحة (تصحيح تلقائي)", "Correct (auto-graded)") : tx("خاطئة (تصحيح تلقائي)", "Wrong (auto-graded)")}
                </span>
              )
            )}
          </div>
        );
      })}
      {writtenAnswers.length > 0 && (
        <button onClick={save} disabled={gradeSubmission.isPending} className="w-full py-2.5 btn-primary text-white rounded-xl text-sm font-medium disabled:opacity-60">
          {gradeSubmission.isPending ? tx("جاري الحفظ...", "Saving...") : tx("حفظ التصحيح", "Save grades")}
        </button>
      )}
    </div>
  );
}
