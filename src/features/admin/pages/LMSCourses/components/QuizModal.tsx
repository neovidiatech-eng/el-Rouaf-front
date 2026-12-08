import { useEffect, useState } from "react";
import { message } from "antd";
import { Plus, Save, Trash2 } from "lucide-react";
import CustomSelect from "../../../../../components/ui/CustomSelect";
import { QUESTION_TYPES, QuestionType, QuizQuestion, QuizQuestionInput } from "../../../../../types/course";
import {
  useCreateSectionQuiz,
  useSectionQuiz,
  useUpdateQuizQuestion,
  useUpdateSectionQuiz,
} from "../../../hooks/useCourses";
import { QUESTION_TYPE_LABELS, inputClass, useTx } from "../courseUtils";
import ModalShell, { FieldError, FieldLabel } from "./ModalShell";

interface Props {
  courseId: string;
  sectionId: string;
  /** true when the section already has a quiz → edit mode */
  hasQuiz: boolean;
  onClose: () => void;
}

interface DraftQuestion {
  key: number;
  type: QuestionType;
  text: string;
  options: { text: string; isCorrect: boolean }[];
}

let draftKey = 0;
const newQuestion = (): DraftQuestion => ({
  key: ++draftKey,
  type: "MCQ",
  text: "",
  options: [
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
  ],
});

export default function QuizModal({ courseId, sectionId, hasQuiz, onClose }: Props) {
  const { tx } = useTx();
  const { data: quiz, isLoading } = useSectionQuiz(sectionId, hasQuiz);
  const createQuiz = useCreateSectionQuiz(courseId);
  const updateQuiz = useUpdateSectionQuiz(courseId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("10");
  const [passingScore, setPassingScore] = useState("60");
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => [newQuestion()]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!quiz) return;
    setTitle(quiz.title ?? "");
    setDescription(quiz.description ?? "");
    setDuration(String(quiz.duration ?? ""));
    setPassingScore(String(quiz.passingScore ?? ""));
  }, [quiz]);

  const updateQuestion = (key: number, patch: Partial<DraftQuestion>) =>
    setQuestions((current) => current.map((question) => (question.key === key ? { ...question, ...patch } : question)));

  const validateMeta = () => {
    if (title.trim().length < 2) return tx("عنوان الاختبار حرفين على الأقل", "Quiz title must be at least 2 characters");
    if (!(Number(duration) >= 1)) return tx("المدة دقيقة على الأقل", "Duration must be at least 1 minute");
    const score = Number(passingScore);
    if (Number.isNaN(score) || score < 0 || score > 100) return tx("درجة النجاح من 0 إلى 100", "Passing score must be 0–100");
    return "";
  };

  const buildQuestions = (): QuizQuestionInput[] | string => {
    if (!questions.length) return tx("أضف سؤال واحد على الأقل", "Add at least one question");
    const result: QuizQuestionInput[] = [];
    for (const [index, question] of questions.entries()) {
      const label = `${tx("سؤال", "Question")} ${index + 1}: `;
      if (!question.text.trim()) return label + tx("نص السؤال مطلوب", "text is required");
      if (question.type === "WRITTEN") {
        result.push({ type: "WRITTEN", text: question.text.trim() });
        continue;
      }
      const options =
        question.type === "TRUE_FALSE"
          ? question.options.slice(0, 2)
          : question.options.filter((option) => option.text.trim());
      if (question.type === "MCQ" && options.length < 2) return label + tx("اختيارين على الأقل", "at least 2 options");
      if (options.filter((option) => option.isCorrect).length !== 1) return label + tx("حدد إجابة صحيحة واحدة", "mark exactly one correct answer");
      result.push({ type: question.type, text: question.text.trim(), options: options.map((option) => ({ text: option.text.trim(), isCorrect: option.isCorrect })) });
    }
    return result;
  };

  const submit = () => {
    const metaError = validateMeta();
    if (metaError) return setError(metaError);
    const meta = {
      title: title.trim(),
      description: description.trim() || null,
      duration: Number(duration),
      passingScore: Number(passingScore),
    };
    const done = {
      onSuccess: () => {
        message.success(tx("تم الحفظ", "Saved"));
        onClose();
      },
    };

    if (hasQuiz) {
      setError("");
      updateQuiz.mutate({ sectionId, payload: meta }, done);
      return;
    }

    const built = buildQuestions();
    if (typeof built === "string") return setError(built);
    setError("");
    createQuiz.mutate({ sectionId, payload: { ...meta, questions: built } }, done);
  };

  const setQuestionType = (question: DraftQuestion, type: QuestionType) => {
    if (type === "TRUE_FALSE") {
      updateQuestion(question.key, {
        type,
        options: [
          { text: tx("صح", "True"), isCorrect: true },
          { text: tx("خطأ", "False"), isCorrect: false },
        ],
      });
    } else if (type === "MCQ") {
      updateQuestion(question.key, { type, options: newQuestion().options });
    } else {
      updateQuestion(question.key, { type, options: [] });
    }
  };

  return (
    <ModalShell
      title={hasQuiz ? tx("تعديل اختبار القسم", "Edit section quiz") : tx("إنشاء اختبار للقسم", "Create section quiz")}
      onClose={onClose}
      onSubmit={submit}
      isSaving={createQuiz.isPending || updateQuiz.isPending}
      size="lg"
    >
      {hasQuiz && isLoading ? (
        <p className="text-sm text-gray-400">{tx("جاري التحميل...", "Loading...")}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-3">
              <FieldLabel required>{tx("عنوان الاختبار", "Quiz title")}</FieldLabel>
              <input value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass()} />
            </div>
            <div className="md:col-span-3">
              <FieldLabel>{tx("الوصف", "Description")}</FieldLabel>
              <textarea rows={2} value={description} onChange={(event) => setDescription(event.target.value)} className={`${inputClass()} resize-none`} />
            </div>
            <div>
              <FieldLabel required>{tx("المدة (دقائق)", "Duration (minutes)")}</FieldLabel>
              <input type="number" min={1} value={duration} onChange={(event) => setDuration(event.target.value)} className={inputClass()} />
            </div>
            <div>
              <FieldLabel required>{tx("درجة النجاح %", "Passing score %")}</FieldLabel>
              <input type="number" min={0} max={100} value={passingScore} onChange={(event) => setPassingScore(event.target.value)} className={inputClass()} />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-800 text-start">{tx("الأسئلة", "Questions")}</h3>
            {hasQuiz ? (
              <>
                <p className="text-xs text-amber-600 text-start">
                  {tx(
                    "الـ API يسمح حالياً بتعديل نص السؤال والإجابة الصحيحة فقط (بدون إضافة أو حذف أسئلة).",
                    "The API currently only allows editing a question's text and correct answer (no adding or removing questions).",
                  )}
                </p>
                {(quiz?.questions ?? []).map((question, index) => (
                  <ExistingQuestionEditor key={question.id} courseId={courseId} sectionId={sectionId} question={question} index={index} />
                ))}
              </>
            ) : (
              <>
                {questions.map((question, index) => (
                  <div key={question.key} className="border border-gray-100 rounded-xl p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">#{index + 1}</span>
                      <div className="w-48">
                        <CustomSelect
                          value={question.type}
                          onChange={(value) => setQuestionType(question, value)}
                          options={QUESTION_TYPES.map((value) => ({ value, label: tx(QUESTION_TYPE_LABELS[value].ar, QUESTION_TYPE_LABELS[value].en) }))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuestions((current) => current.filter((item) => item.key !== question.key))}
                        className="ms-auto p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <input
                      value={question.text}
                      onChange={(event) => updateQuestion(question.key, { text: event.target.value })}
                      placeholder={tx("نص السؤال", "Question text")}
                      className={inputClass()}
                    />
                    {question.type !== "WRITTEN" && (
                      <div className="space-y-2">
                        {question.options.map((option, optionIndex) => (
                          <div key={optionIndex} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${question.key}`}
                              checked={option.isCorrect}
                              onChange={() =>
                                updateQuestion(question.key, {
                                  options: question.options.map((item, i) => ({ ...item, isCorrect: i === optionIndex })),
                                })
                              }
                              title={tx("الإجابة الصحيحة", "Correct answer")}
                            />
                            <input
                              value={option.text}
                              disabled={question.type === "TRUE_FALSE"}
                              onChange={(event) =>
                                updateQuestion(question.key, {
                                  options: question.options.map((item, i) => (i === optionIndex ? { ...item, text: event.target.value } : item)),
                                })
                              }
                              placeholder={`${tx("اختيار", "Option")} ${optionIndex + 1}`}
                              className={inputClass()}
                            />
                            {question.type === "MCQ" && question.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuestion(question.key, { options: question.options.filter((_, i) => i !== optionIndex) })
                                }
                                className="p-1 text-gray-400 hover:text-red-500"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                        {question.type === "MCQ" && (
                          <button
                            type="button"
                            onClick={() => updateQuestion(question.key, { options: [...question.options, { text: "", isCorrect: false }] })}
                            className="text-xs text-blue-600 hover:underline"
                          >
                            + {tx("إضافة اختيار", "Add option")}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setQuestions((current) => [...current, newQuestion()])}
                  className="w-full flex items-center justify-center gap-2 border border-dashed border-gray-300 hover:border-blue-400 text-gray-500 py-2.5 rounded-xl text-sm"
                >
                  <Plus className="w-4 h-4" /> {tx("إضافة سؤال", "Add question")}
                </button>
              </>
            )}
          </div>
        </>
      )}
      <FieldError message={error} />
    </ModalShell>
  );
}

function ExistingQuestionEditor({
  courseId,
  sectionId,
  question,
  index,
}: {
  courseId: string;
  sectionId: string;
  question: QuizQuestion;
  index: number;
}) {
  const { tx } = useTx();
  const updateQuestion = useUpdateQuizQuestion(courseId);
  const initialCorrect = question.options?.find((option) => option.isCorrect)?.id ?? "";
  const [text, setText] = useState(question.text);
  const [correctOptionId, setCorrectOptionId] = useState(initialCorrect);
  const isDirty = text.trim() !== question.text || correctOptionId !== initialCorrect;

  const save = () => {
    if (!text.trim()) return;
    updateQuestion.mutate(
      {
        sectionId,
        questionId: question.id,
        payload: {
          ...(text.trim() !== question.text ? { text: text.trim() } : {}),
          ...(correctOptionId && correctOptionId !== initialCorrect ? { correctOptionId } : {}),
        },
      },
      { onSuccess: () => message.success(tx("تم تحديث السؤال", "Question updated")) },
    );
  };

  return (
    <div className="border border-gray-100 rounded-xl p-3 space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-gray-500">
          #{index + 1} · {tx(QUESTION_TYPE_LABELS[question.type]?.ar ?? question.type, QUESTION_TYPE_LABELS[question.type]?.en ?? question.type)}
        </span>
        <button
          type="button"
          disabled={!isDirty || updateQuestion.isPending}
          onClick={save}
          className="ms-auto flex items-center gap-1 text-xs px-2 py-1 rounded-lg btn-primary text-white disabled:opacity-40"
        >
          <Save className="w-3.5 h-3.5" /> {tx("حفظ السؤال", "Save question")}
        </button>
      </div>
      <input value={text} onChange={(event) => setText(event.target.value)} className={inputClass()} />
      {(question.options ?? []).map((option) => (
        <label key={option.id} className="flex items-center gap-2 text-sm text-gray-700">
          <input type="radio" name={`existing-${question.id}`} checked={correctOptionId === option.id} onChange={() => setCorrectOptionId(option.id)} />
          {option.text}
        </label>
      ))}
    </div>
  );
}
