import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HelpCircle, Plus, FolderPlus, Pencil, Power, PowerOff } from "lucide-react";
import { message } from "antd";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

interface QuestionCategory {
  id: string;
  slug?: string;
  name?: string;
  name_ar?: string;
  name_en?: string;
  order?: number;
  isActive?: boolean;
  active?: boolean;
}

interface QuestionItem {
  id: string;
  text: string;
  options: (string | { id?: string; text?: string; isCorrect?: boolean; order?: number })[];
  correctIndex?: number;
  correctAnswer?: string | number;
  categoryId: string;
  category?: QuestionCategory;
  order?: number;
  isActive?: boolean;
  active?: boolean;
}

export default function QuestionBank() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();

  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<QuestionCategory | null>(null);
  const [catSlug, setCatSlug] = useState("");
  const [catNameAr, setCatNameAr] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catOrder, setCatOrder] = useState("1");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const [showQModal, setShowQModal] = useState(false);
  const [editingQ, setEditingQ] = useState<QuestionItem | null>(null);
  const [qText, setQText] = useState("");
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");
  const [opt3, setOpt3] = useState("");
  const [correctIdx, setCorrectIdx] = useState(0);
  const [selectedCatId, setSelectedCatId] = useState("");
  const [qOrder, setQOrder] = useState("1");

  const optionText = (option: QuestionItem["options"][number] | undefined) =>
    typeof option === "string" ? option : option?.text ?? "";

  const { data: catsData, isLoading: catsLoading } = useQuery({
    queryKey: ["question-categories"],
    queryFn: async () => {
      const res = await api.get("/questions/categories");
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.categories ?? raw?.items ?? [];
    },
  });

  const { data: questionsData, isLoading: qLoading } = useQuery({
    queryKey: ["questions-bank"],
    queryFn: async () => {
      const res = await api.get("/questions");
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.questions ?? raw?.items ?? [];
    },
  });

  const saveCatMutation = useMutation({
    mutationFn: async (payload: { id?: string; slug: string; name_ar: string; name_en: string; order: number }) => {
      const { id, ...body } = payload;
      if (id) {
        return (await api.patch(`/questions/categories/${id}`, body)).data;
      }
      return (await api.post("/questions/categories", body)).data;
    },
    onSuccess: () => {
      message.success(tx("تم حفظ القسم بنجاح", "Category saved successfully"));
      queryClient.invalidateQueries({ queryKey: ["question-categories"] });
      setShowCatModal(false);
      setEditingCat(null);
      setCatSlug("");
      setCatNameAr("");
      setCatNameEn("");
      setCatOrder("1");
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل حفظ القسم", "Failed to save category"));
    },
  });

  const toggleCategoryMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) =>
      (await api.patch(`/questions/categories/${id}`, { active })).data,
    onSuccess: () => {
      message.success(tx("تم تحديث حالة القسم", "Category status updated"));
      queryClient.invalidateQueries({ queryKey: ["question-categories"] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل تحديث حالة القسم", "Failed to update category status"));
    },
  });

  const saveQMutation = useMutation({
    mutationFn: async (payload: {
      id?: string;
      text: string;
      options: string[];
      correctIndex: number;
      categoryId: string;
      order: number;
    }) => {
      const { id, ...body } = payload;
      if (id) {
        return (await api.patch(`/questions/${id}`, body)).data;
      }
      return (await api.post("/questions", body)).data;
    },
    onSuccess: () => {
      message.success(tx("تم حفظ السؤال بنجاح", "Question saved successfully"));
      queryClient.invalidateQueries({ queryKey: ["questions-bank"] });
      setShowQModal(false);
      setEditingQ(null);
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل حفظ السؤال", "Failed to save question"));
    },
  });

  const toggleQuestionMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) =>
      (await api.patch(`/questions/${id}`, { active })).data,
    onSuccess: () => {
      message.success(tx("تم تحديث حالة السؤال", "Question status updated"));
      queryClient.invalidateQueries({ queryKey: ["questions-bank"] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل تحديث حالة السؤال", "Failed to update question status"));
    },
  });

  const categories: QuestionCategory[] = Array.isArray(catsData) ? catsData : [];
  const questions: QuestionItem[] = Array.isArray(questionsData) ? questionsData : [];
  const displayedQuestions = selectedCategoryId
    ? questions.filter((question) => (question.categoryId || question.category?.id) === selectedCategoryId)
    : questions;
  const categoryLabel = (category?: QuestionCategory) =>
    isAr
      ? category?.name_ar || category?.name || category?.name_en || ""
      : category?.name_en || category?.name || category?.name_ar || "";
  const isCategoryActive = (category: QuestionCategory) => category.active ?? category.isActive ?? true;
  const isQuestionActive = (question: QuestionItem) => question.active ?? question.isActive ?? true;
  const activeCategories = categories.filter(isCategoryActive);
  const selectableCategories = categories.filter(
    (category) => isCategoryActive(category) || category.id === editingQ?.categoryId,
  );

  const openAddQuestion = () => {
    setEditingQ(null);
    setQText("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
    setCorrectIdx(0);
    setSelectedCatId(activeCategories[0]?.id || "");
    setQOrder(String(questions.length + 1));
    setShowQModal(true);
  };

  const openEditQuestion = (q: QuestionItem) => {
    setEditingQ(q);
    setQText(q.text);
    setOpt1(optionText(q.options?.[0]));
    setOpt2(optionText(q.options?.[1]));
    setOpt3(optionText(q.options?.[2]));
    const correctOptionIndex = q.options?.findIndex((option) => typeof option !== "string" && option.isCorrect);
    const suppliedCorrectIndex = Number(q.correctIndex ?? q.correctAnswer);
    setCorrectIdx(correctOptionIndex != null && correctOptionIndex >= 0 ? correctOptionIndex : Number.isInteger(suppliedCorrectIndex) ? suppliedCorrectIndex : 0);
    setSelectedCatId(q.categoryId);
    setQOrder(String(q.order ?? 1));
    setShowQModal(true);
  };

  return (
    <div className="p-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tx("بنك الأسئلة", "Question Bank")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {tx("إدارة أقسام الأسئلة وإضافة الأسئلة وترتيبها", "Manage question categories, questions, and ordering")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditingCat(null);
              setCatSlug("");
              setCatNameAr("");
              setCatNameEn("");
              setCatOrder(String(categories.length + 1));
              setShowCatModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 bg-white rounded-xl text-sm font-medium hover:bg-gray-50"
          >
            <FolderPlus className="w-4 h-4" />
            {tx("إضافة قسم", "Add Category")}
          </button>
          <button
            disabled={activeCategories.length === 0}
            onClick={openAddQuestion}
            className="flex items-center gap-2 px-5 py-2.5 btn-primary text-white rounded-xl font-medium text-sm disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {tx("إضافة سؤال", "Add Question")}
          </button>
        </div>
      </div>

      {!catsLoading && categories.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center text-gray-500">
          <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-base font-medium">{tx("بنك الأسئلة لسه فاضي", "Question bank is still empty")}</p>
          <p className="text-xs text-gray-400 mt-1">
            {tx("ابدأ بإضافة أول قسم لتتمكن من إضافة الأسئلة بداخله", "Add your first category to start adding questions")}
          </p>
        </div>
      ) : (
        <>
          {/* Category filter */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategoryId(null)}
              aria-pressed={selectedCategoryId === null}
              className={`px-3 py-1.5 rounded-xl border text-sm font-medium transition-colors ${
                selectedCategoryId === null
                  ? "btn-primary text-white border-transparent"
                  : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tx("كل الأسئلة", "All Questions")} ({questions.length})
            </button>
            {categories.map((cat) => (
              <div
                key={cat.id}
                className={`inline-flex items-center gap-1.5 rounded-xl border transition-colors ${
                  selectedCategoryId === cat.id
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-gray-200 bg-white hover:bg-gray-50"
                } ${isCategoryActive(cat) ? "" : "opacity-60"}`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  aria-pressed={selectedCategoryId === cat.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm"
                >
                  <span className="font-medium text-gray-800">{categoryLabel(cat)}</span>
                  <span className="text-xs text-gray-400">
                    ({questions.filter((question) => (question.categoryId || question.category?.id) === cat.id).length})
                  </span>
                </button>
                <button
                  onClick={() => {
                    setEditingCat(cat);
                    setCatSlug(cat.slug || "");
                    setCatNameAr(cat.name_ar || cat.name || "");
                    setCatNameEn(cat.name_en || cat.name || "");
                    setCatOrder(String(cat.order ?? 1));
                    setShowCatModal(true);
                  }}
                  className="text-gray-400 hover:text-primary"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => toggleCategoryMutation.mutate({ id: cat.id, active: !isCategoryActive(cat) })}
                  disabled={toggleCategoryMutation.isPending}
                  title={isCategoryActive(cat) ? tx("إيقاف القسم", "Deactivate category") : tx("تفعيل القسم", "Activate category")}
                  className="text-gray-400 hover:text-primary disabled:opacity-50"
                >
                  {isCategoryActive(cat) ? <PowerOff className="w-3.5 h-3.5" /> : <Power className="w-3.5 h-3.5" />}
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {qLoading ? (
              <TableSkeleton rows={6} columns={5} />
            ) : displayedQuestions.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <p>
                  {selectedCategoryId
                    ? tx("لا توجد أسئلة في هذا القسم بعد", "No questions in this category yet")
                    : tx("لا توجد أسئلة مضافة بعد", "No questions added yet")}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                    <tr>
                      <th className="px-4 py-3 text-start">#</th>
                      <th className="px-4 py-3 text-start">{tx("السؤال", "Question")}</th>
                      <th className="px-4 py-3 text-start">{tx("القسم", "Category")}</th>
                      <th className="px-4 py-3 text-start">{tx("الإجابة الصحيحة", "Correct Answer")}</th>
                      <th className="px-4 py-3 text-start">{tx("الإجراءات", "Actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {displayedQuestions.map((q) => {
                      const cat = categories.find((c) => c.id === q.categoryId) || q.category;
                      const correctIndex = Number(q.correctIndex ?? q.correctAnswer);
                      const correctOpt = optionText(q.options?.[correctIndex]) || q.correctAnswer || "—";
                      const active = isQuestionActive(q);
                      return (
                        <tr key={q.id} className={`hover:bg-gray-50 ${active ? "" : "opacity-60"}`}>
                          <td className="px-4 py-3 text-gray-400 font-mono text-xs">{q.order ?? "—"}</td>
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {q.text}
                            {!active && <span className="ms-2 text-xs text-gray-500">{tx("متوقف", "Inactive")}</span>}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{categoryLabel(cat) || "—"}</td>
                          <td className="px-4 py-3 text-green-700 font-medium">{String(correctOpt)}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button onClick={() => openEditQuestion(q)} className="p-1.5 text-primary hover:bg-primary/10 rounded-lg">
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => toggleQuestionMutation.mutate({ id: q.id, active: !active })}
                                disabled={toggleQuestionMutation.isPending}
                                title={active ? tx("إيقاف السؤال", "Deactivate question") : tx("تفعيل السؤال", "Activate question")}
                                className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg disabled:opacity-50"
                              >
                                {active ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {showCatModal && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowCatModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">
              {editingCat ? tx("تعديل القسم", "Edit Category") : tx("إضافة قسم جديد", "Add Category")}
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Slug {editingCat && <span className="text-xs font-normal text-gray-400">({tx("لا يمكن تغييره بعد إنشاء القسم", "Cannot be changed after creation")})</span>}
              </label>
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value.trim().toLowerCase().replace(/\s+/g, "-"))}
                placeholder="hy81-29or-2"
                readOnly={Boolean(editingCat)}
                className={`w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm ${editingCat ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""}`}
                dir="ltr"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{tx("اسم القسم بالعربية", "Category Name (Arabic)")}</label>
                <input
                  type="text"
                  value={catNameAr}
                  onChange={(e) => setCatNameAr(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                  dir="rtl"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{tx("اسم القسم بالإنجليزية", "Category Name (English)")}</label>
                <input
                  type="text"
                  value={catNameEn}
                  onChange={(e) => setCatNameEn(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                  dir="ltr"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("الترتيب", "Order")}</label>
              <input
                type="number"
                min="1"
                value={catOrder}
                onChange={(e) => setCatOrder(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowCatModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tx("إلغاء", "Cancel")}
              </button>
              <button
                disabled={!catSlug.trim() || !catNameAr.trim() || !catNameEn.trim() || saveCatMutation.isPending}
                onClick={() => saveCatMutation.mutate({
                  id: editingCat?.id,
                  slug: catSlug.trim(),
                  name_ar: catNameAr.trim(),
                  name_en: catNameEn.trim(),
                  order: Number(catOrder) || 1,
                })}
                className="px-5 py-2 text-sm btn-primary text-white rounded-xl disabled:opacity-50"
              >
                {tx("حفظ", "Save")}
              </button>
            </div>
          </div>
        </div>
      )}

      {showQModal && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowQModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">
              {editingQ ? tx("تعديل السؤال", "Edit Question") : tx("إضافة سؤال جديد", "Add Question")}
            </h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("القسم", "Category")}</label>
              <select
                value={selectedCatId}
                onChange={(e) => setSelectedCatId(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              >
                {selectableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryLabel(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("نص السؤال", "Question Text")}</label>
              <textarea rows={2} value={qText} onChange={(e) => setQText(e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm" />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">{tx("الاختيارات الثلاثة (حدد الصحيح)", "3 Options (select correct)")}</label>
              {[
                { val: opt1, set: setOpt1, idx: 0 },
                { val: opt2, set: setOpt2, idx: 1 },
                { val: opt3, set: setOpt3, idx: 2 },
              ].map(({ val, set, idx }) => (
                <div key={idx} className="flex items-center gap-2">
                  <input type="radio" name="correctOpt" checked={correctIdx === idx} onChange={() => setCorrectIdx(idx)} />
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => set(e.target.value)}
                    placeholder={`${tx("اختيار", "Option")} ${idx + 1}`}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("الترتيب", "Order")}</label>
              <input
                type="number"
                min="1"
                value={qOrder}
                onChange={(e) => setQOrder(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowQModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tx("إلغاء", "Cancel")}
              </button>
              <button
                disabled={!qText.trim() || !opt1.trim() || !opt2.trim() || !opt3.trim() || !selectedCatId || saveQMutation.isPending}
                onClick={() =>
                  saveQMutation.mutate({
                    id: editingQ?.id,
                    text: qText.trim(),
                    options: [opt1.trim(), opt2.trim(), opt3.trim()],
                    correctIndex: correctIdx,
                    categoryId: selectedCatId,
                    order: Number(qOrder) || 1,
                  })
                }
                className="px-5 py-2 text-sm btn-primary text-white rounded-xl disabled:opacity-50"
              >
                {tx("حفظ", "Save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
