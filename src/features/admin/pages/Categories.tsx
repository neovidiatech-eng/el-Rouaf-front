import { useMemo, useState } from "react";
import { message } from "antd";
import { BookOpen, FolderOpen, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useConfirm } from "../../../hooks/useConfirm";
import { useLanguage } from "../../../contexts/LanguageContext";
import { CategoryItem, CategoryMutationInput } from "../../../types/categories";
import { useCategories, useCreateCategory, useDeleteCategory, useUpdateCategory } from "../hooks/useCategories";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

const emptyForm = (locale: string): CategoryMutationInput => ({
  name: "",
  description: "",
  slug: "",
  locale,
});

export default function Categories() {
  const { language } = useLanguage();
  const isArabic = language === "ar";
  const { data, isLoading, isError, error } = useCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const { confirm, ConfirmDialog } = useConfirm();
  const categories = data?.data?.categories ?? [];

  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [form, setForm] = useState<CategoryMutationInput>(() => emptyForm(language));
  const [formError, setFormError] = useState("");
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return categories;
    return categories.filter((category) =>
      category.slug.toLowerCase().includes(normalizedSearch)
      || category.translations.some((translation) =>
        translation.name.toLowerCase().includes(normalizedSearch)
        || translation.description.toLowerCase().includes(normalizedSearch),
      ),
    );
  }, [categories, search]);

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingCategory(null);
    setForm(emptyForm(language));
    setFormError("");
  };

  const openCreate = () => {
    setIsFormOpen(true);
    setEditingCategory(null);
    setForm(emptyForm(language));
    setFormError("");
  };

  const openEdit = (category: CategoryItem) => {
    const translation = category.translations.find((item) => item.locale === language)
      || category.translations[0];
    setEditingCategory(category);
    setIsFormOpen(true);
    setForm({
      name: translation?.name ?? "",
      description: translation?.description ?? "",
      slug: category.slug,
      locale: translation?.locale ?? language,
    });
    setFormError("");
  };

  const changeLocale = (locale: string) => {
    const translation = editingCategory?.translations.find((item) => item.locale === locale);
    setForm((current) => ({
      ...current,
      locale,
      name: translation?.name ?? "",
      description: translation?.description ?? "",
    }));
  };

  const handleDelete = async (category: CategoryItem) => {
    const translation = category.translations.find((item) => item.locale === language) || category.translations[0];
    const name = translation?.name || category.slug;
    const hasCourses = category.coursesCount > 0;
    const confirmed = await confirm({
      title: isArabic ? "حذف التصنيف" : "Delete category",
      message: isArabic
        ? `هل أنت متأكد من حذف "${name}"؟${hasCourses ? ` هذا التصنيف مرتبط بـ ${category.coursesCount} كورس، انقلهم لتصنيف آخر أولاً.` : ""} لا يمكن التراجع عن هذا الإجراء.`
        : `Delete "${name}"?${hasCourses ? ` It is linked to ${category.coursesCount} course(s); move them to another category first.` : ""} This cannot be undone.`,
      confirmText: isArabic ? "حذف" : "Delete",
      cancelText: isArabic ? "إلغاء" : "Cancel",
    });
    if (!confirmed) return;
    deleteMutation.mutate(category.id, {
      onSuccess: () => message.success(isArabic ? "تم حذف التصنيف" : "Category deleted"),
    });
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    const onError = (mutationError: Error) => setFormError(mutationError.message);

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, data: form }, {
        onSuccess: closeForm,
        onError,
      });
    } else {
      createMutation.mutate(form, {
        onSuccess: closeForm,
        onError,
      });
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6" dir={isArabic ? "rtl" : "ltr"}>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isArabic ? "التصنيفات" : "Categories"}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {isArabic ? "عرض وإدارة تصنيفات الكورسات" : "View and manage course categories"}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          {isArabic ? "إضافة تصنيف" : "Add category"}
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><FolderOpen className="h-6 w-6" /></div>
          <div>
            <p className="text-sm text-gray-500">{isArabic ? "إجمالي التصنيفات" : "Total categories"}</p>
            <p className="text-2xl font-bold text-gray-900">{categories.length}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600"><BookOpen className="h-6 w-6" /></div>
          <div>
            <p className="text-sm text-gray-500">{isArabic ? "إجمالي الكورسات" : "Total courses"}</p>
            <p className="text-2xl font-bold text-gray-900">{categories.reduce((sum, category) => sum + category.coursesCount, 0)}</p>
          </div>
        </div>
      </section>

      <div className="relative">
        <Search className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 ${isArabic ? "right-4" : "left-4"}`} />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={isArabic ? "ابحث بالاسم أو الرابط المختصر..." : "Search by name or slug..."}
          className={`w-full rounded-xl border border-gray-200 bg-white py-3 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 ${isArabic ? "pr-11 pl-4" : "pl-11 pr-4"}`}
        />
      </div>

      {isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error instanceof Error ? error.message : (isArabic ? "تعذر تحميل التصنيفات" : "Could not load categories")}
        </div>
      ) : isLoading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">
          <FolderOpen className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          {isArabic ? "لا توجد تصنيفات مطابقة" : "No matching categories"}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredCategories.map((category) => {
            const primaryTranslation = category.translations.find((item) => item.locale === language)
              || category.translations.find((item) => item.locale === "en")
              || category.translations[0];
            return (
              <article key={category.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {category.image ? (
                  <img src={category.image} alt={primaryTranslation?.name || category.slug} className="h-36 w-full object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-400"><FolderOpen className="h-10 w-10" /></div>
                )}
                <div className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-gray-900">{primaryTranslation?.name || category.slug}</h2>
                      <p className="mt-1 text-xs text-gray-400">{category.slug}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" onClick={() => openEdit(category)} className="rounded-lg p-2 text-gray-500 hover:bg-blue-50 hover:text-blue-600" aria-label={isArabic ? "تعديل التصنيف" : "Edit category"} title={isArabic ? "تعديل" : "Edit"}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(category)}
                        disabled={deleteMutation.isPending}
                        className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        aria-label={isArabic ? "حذف التصنيف" : "Delete category"}
                        title={isArabic ? "حذف" : "Delete"}
                      >
                        {deleteMutation.isPending && deleteMutation.variables === category.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <p className="min-h-10 text-sm text-gray-500">{primaryTranslation?.description || (isArabic ? "لا يوجد وصف" : "No description")}</p>
                  <div className="flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500">
                    <span>{isArabic ? "عدد الكورسات" : "Courses"}</span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">{category.coursesCount}</span>
                  </div>
                  {category.translations.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {category.translations.map((translation) => (
                        <span key={translation.id} className="rounded-full bg-gray-100 px-2 py-1 text-[11px] text-gray-500">{translation.locale.toUpperCase()}</span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={closeForm}>
          <form onSubmit={submit} onClick={(event) => event.stopPropagation()} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">{editingCategory ? (isArabic ? "تعديل التصنيف" : "Edit category") : (isArabic ? "إضافة تصنيف" : "Add category")}</h2>
              <button type="button" onClick={closeForm} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"><X className="h-5 w-5" /></button>
            </div>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-gray-700">{isArabic ? "اللغة" : "Language"}</span>
              <select value={form.locale} onChange={(event) => changeLocale(event.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2.5">
                <option value="ar">العربية (ar)</option>
                <option value="en">English (en)</option>
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-gray-700">{isArabic ? "الاسم" : "Name"}</span>
              <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2.5" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-gray-700">{isArabic ? "الوصف" : "Description"}</span>
              <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} className="w-full rounded-lg border border-gray-200 px-3 py-2.5" />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-gray-700">Slug</span>
              <input required value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value.trim().toLowerCase().replace(/\s+/g, "-") })} className="w-full rounded-lg border border-gray-200 px-3 py-2.5" dir="ltr" />
            </label>
            {formError && <p className="text-sm text-red-600">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={closeForm} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">{isArabic ? "إلغاء" : "Cancel"}</button>
              <button type="submit" disabled={isSaving} className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white disabled:opacity-50">
                {isSaving ? (isArabic ? "جارٍ الحفظ..." : "Saving...") : (editingCategory ? (isArabic ? "حفظ التعديلات" : "Save changes") : (isArabic ? "إضافة" : "Create"))}
              </button>
            </div>
          </form>
        </div>
      )}
      {ConfirmDialog}
    </div>
  );
}
