import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X, SlidersHorizontal } from "lucide-react";
import { message } from "antd";
import api from "../../lib/axios";
import { useLanguage } from "../../contexts/LanguageContext";
import { useTeacher } from "../../features/admin/hooks/useTeacher";
import { usePlans } from "../../features/admin/hooks/usePlans";
import { updateStudentPlan } from "../../features/admin/services/StudentServices";

interface StudentQuickActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: any | null;
}

export default function StudentQuickActionsModal({
  isOpen,
  onClose,
  student,
}: StudentQuickActionsModalProps) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();

  const [sessionsCount, setSessionsCount] = useState(String(student?.sessions_remaining ?? student?.sessions ?? ""));
  const [sessionsReason, setSessionsReason] = useState("");
  const [teacherId, setTeacherId] = useState(student?.teacherId || "");
  const [planId, setPlanId] = useState(student?.planId || "");

  const { data: teachersData } = useTeacher({ limit: 100 });
  const { data: plansData } = usePlans();

  const teachersList: any[] = (teachersData as any)?.teachers || (teachersData as any)?.data?.teachers || (Array.isArray(teachersData) ? teachersData : []);
  const plansList: any[] = Array.isArray(plansData) ? plansData : (plansData as any)?.data?.plans || [];

  const invalidateStudents = () => queryClient.invalidateQueries({ queryKey: ["students"] });

  const sessionsMutation = useMutation({
    mutationFn: async (payload: { sessionsRemaining: number; reason: string }) =>
      (await api.patch(`/students/${student.id}/sessions`, payload)).data,
    onSuccess: () => {
      message.success(tx("تم تحديث عدد الحصص", "Sessions updated"));
      invalidateStudents();
      setSessionsReason("");
    },
    onError: (err: any) => message.error(err?.response?.data?.message || tx("فشل التحديث", "Update failed")),
  });

  const teacherMutation = useMutation({
    mutationFn: async (tId: string) => (await api.patch(`/students/${student.id}/teacher`, { teacherId: tId })).data,
    onSuccess: () => {
      message.success(tx("تم تعيين المعلم", "Teacher assigned"));
      invalidateStudents();
    },
    onError: (err: any) => message.error(err?.response?.data?.message || tx("فشل تعيين المعلم", "Failed to assign teacher")),
  });

  const planMutation = useMutation({
    mutationFn: async (pId: string) => updateStudentPlan(student.id, pId),
    onSuccess: () => {
      message.success(tx("تم تغيير خطة الطالب", "Student plan updated"));
      invalidateStudents();
    },
    onError: (err: any) => message.error(err?.response?.data?.message || tx("فشل تغيير الخطة", "Failed to update plan")),
  });

  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-5" dir={isAr ? "rtl" : "ltr"} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-gray-900">
              {tx("إجراءات الطالب", "Student Actions")} — {student.user?.name || ""}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Sessions count */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">{tx("تعديل عدد الحصص", "Adjust Sessions Count")}</label>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              step="1"
              value={sessionsCount}
              onChange={(e) => setSessionsCount(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm"
              dir="ltr"
            />
            <button
              disabled={sessionsMutation.isPending || sessionsCount === "" || !sessionsReason.trim()}
              onClick={() => sessionsMutation.mutate({ sessionsRemaining: Number(sessionsCount), reason: sessionsReason.trim() })}
              className="px-4 py-2 btn-primary text-white rounded-xl text-sm disabled:opacity-50"
            >
              {sessionsMutation.isPending ? tx("جاري الحفظ...", "Saving...") : tx("حفظ الحصص", "Save")}
            </button>
          </div>
          <input
            type="text"
            value={sessionsReason}
            onChange={(e) => setSessionsReason(e.target.value)}
            placeholder={tx("سبب تعديل عدد الحصص", "Reason for changing sessions")}
            className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
          />
        </div>

        {/* Assign teacher */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">{tx("تعيين معلم للطالب", "Assign Teacher")}</label>
          <div className="flex gap-2">
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm"
            >
              <option value="">{tx("اختر المعلم...", "Select teacher...")}</option>
              {teachersList.map((t: any) => (
                <option key={t.id} value={t.id}>
                  {t.user?.name || t.name || t.id}
                </option>
              ))}
            </select>
            <button
              disabled={teacherMutation.isPending || !teacherId}
              onClick={() => teacherMutation.mutate(teacherId)}
              className="px-4 py-2 btn-primary text-white rounded-xl text-sm disabled:opacity-50"
            >
              {tx("تعيين", "Assign")}
            </button>
          </div>
        </div>

        {/* Change plan */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">{tx("تغيير خطة الطالب", "Change Plan")}</label>
          <div className="flex gap-2">
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-sm"
            >
              <option value="">{tx("اختر الخطة...", "Select plan...")}</option>
              {plansList.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {isAr ? p.name_ar || p.name_en : p.name_en || p.name_ar}
                </option>
              ))}
            </select>
            <button
              disabled={planMutation.isPending || !planId}
              onClick={() => planMutation.mutate(planId)}
              className="px-4 py-2 btn-primary text-white rounded-xl text-sm disabled:opacity-50"
            >
              {tx("تغيير", "Update")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
