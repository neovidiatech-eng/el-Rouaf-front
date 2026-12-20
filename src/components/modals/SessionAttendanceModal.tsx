import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, UserCheck, Loader2 } from "lucide-react";
import { message } from "antd";
import api from "../../lib/axios";
import { useLanguage } from "../../contexts/LanguageContext";

interface SessionAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string | null;
  sessionTitle?: string;
}

export default function SessionAttendanceModal({
  isOpen,
  onClose,
  sessionId,
  sessionTitle,
}: SessionAttendanceModalProps) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["schedule-attendance", sessionId],
    enabled: isOpen && !!sessionId,
    queryFn: async () => {
      const res = await api.get(`/schedules/${sessionId}/attendance`);
      return res.data?.data ?? res.data;
    },
  });

  const patchMutation = useMutation({
    mutationFn: async (payload: { studentId?: string; status: string; notes?: string }) => {
      const res = await api.patch(`/schedules/${sessionId}/attendance`, payload);
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم تحديث الحضور بنجاح", "Attendance updated successfully"));
      queryClient.invalidateQueries({ queryKey: ["schedule-attendance", sessionId] });
      setNotes("");
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل تحديث الحضور", "Failed to update attendance"));
    },
  });

  if (!isOpen || !sessionId) return null;

  const records: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.attendances)
    ? data.attendances
    : Array.isArray(data?.records)
    ? data.records
    : data?.student
    ? [data]
    : [];

  return (
    <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto" dir={isAr ? "rtl" : "ltr"} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold text-gray-900">
              {tx("حضور الجلسة", "Session Attendance")} {sessionTitle ? `— ${sessionTitle}` : ""}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {isLoading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : records.length === 0 ? (
          <div className="py-8 text-center text-gray-500 text-sm">
            {tx("لا توجد سجلات حضور مسجلة لهذه الجلسة بعد", "No attendance records found for this session yet")}
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((rec: any, idx: number) => {
              const studentName = rec.student?.user?.name || rec.studentName || rec.user?.name || tx("طالب", "Student");
              const status = rec.status || (rec.attended ? "present" : "absent");
              return (
                <div key={rec.id || rec.studentId || idx} className="p-4 border border-gray-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{studentName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {tx("الحالة", "Status")}: <span className="font-medium">{status}</span>
                      {rec.source ? ` · ${tx("المصدر", "Source")}: ${rec.source}` : ""}
                    </p>
                    {(rec.correctedBy || rec.correctedAt) && (
                      <p className="text-xs text-amber-700 mt-1">
                        {tx("صحّحه", "Corrected by")}: {rec.correctedBy?.name || rec.correctedBy || "Admin"}
                        {rec.correctedAt ? ` (${new Date(rec.correctedAt).toLocaleString(isAr ? "ar-EG" : "en-US")})` : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={patchMutation.isPending}
                      onClick={() =>
                        patchMutation.mutate({
                          studentId: rec.studentId || rec.student?.id,
                          status: "present",
                          notes: notes.trim() || undefined,
                        })
                      }
                      className="px-3 py-1.5 text-xs font-medium bg-green-50 text-green-700 hover:bg-green-100 rounded-lg"
                    >
                      {tx("حاضر", "Present")}
                    </button>
                    <button
                      disabled={patchMutation.isPending}
                      onClick={() =>
                        patchMutation.mutate({
                          studentId: rec.studentId || rec.student?.id,
                          status: "absent",
                          notes: notes.trim() || undefined,
                        })
                      }
                      className="px-3 py-1.5 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 rounded-lg"
                    >
                      {tx("غائب", "Absent")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">{tx("ملاحظة التصحيح (اختياري)", "Correction note (optional)")}</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={tx("سبب تصحيح الحضور...", "Reason for correction...")}
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm"
          />
        </div>
      </div>
    </div>
  );
}
