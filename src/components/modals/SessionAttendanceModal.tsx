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
      queryClient.invalidateQueries({ queryKey: ["schedule-attendance-status", sessionId] });
      setNotes("");
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل تحديث الحضور", "Failed to update attendance"));
    },
  });

  if (!isOpen || !sessionId) return null;

  const records: any[] = Array.isArray(data)
    ? data
    : Array.isArray(data?.students)
    ? data.students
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
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                <p className="text-xs text-gray-500">{tx("حالة الجلسة", "Session Status")}</p>
                <p className="mt-1 font-semibold text-gray-900">{data?.sessionStatus || "-"}</p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                <p className="text-xs text-gray-500">{tx("المادة", "Subject")}</p>
                <p className="mt-1 font-semibold text-gray-900">{data?.subject || "-"}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {data?.isGroup ? tx("جلسة جماعية", "Group session") : tx("جلسة فردية", "Individual session")}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 sm:col-span-2">
                <p className="text-xs text-gray-500">{tx("المعلم", "Teacher")}</p>
                <p className="mt-1 font-semibold text-gray-900">{data?.teacher?.name || "-"}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {tx("الحضور", "Attendance")}: {data?.teacher?.isCompleted ? tx("مكتمل", "Completed") : tx("غير مكتمل", "Not completed")}
                  {typeof data?.teacher?.isLate === "boolean" && ` · ${data.teacher.isLate ? tx("متأخر", "Late") : tx("في الموعد", "On time")}`}
                  {typeof data?.teacher?.durationMinutes === "number" && ` · ${data.teacher.durationMinutes.toFixed(1)} ${tx("دقيقة", "min")}`}
                </p>
                {(data?.teacher?.joinTime || data?.teacher?.leaveTime) && (
                  <p className="mt-1 text-xs text-gray-500" dir="ltr">
                    {data?.teacher?.joinTime ? new Date(data.teacher.joinTime).toLocaleString(isAr ? "ar-EG" : "en-US") : "-"}
                    {" — "}
                    {data?.teacher?.leaveTime ? new Date(data.teacher.leaveTime).toLocaleString(isAr ? "ar-EG" : "en-US") : "-"}
                  </p>
                )}
              </div>
              {(data?.startTime || data?.endTime) && (
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 sm:col-span-2">
                  <p className="text-xs text-gray-500">{tx("موعد الجلسة", "Session Time")}</p>
                  <p className="mt-1 text-sm font-medium text-gray-900" dir="ltr">
                    {data?.startTime ? new Date(data.startTime).toLocaleString(isAr ? "ar-EG" : "en-US") : "-"}
                    {" — "}
                    {data?.endTime ? new Date(data.endTime).toLocaleString(isAr ? "ar-EG" : "en-US") : "-"}
                  </p>
                </div>
              )}
            </div>
            {data?.attendanceLastChanged && (
              <p className="text-xs text-gray-500">
                {tx("آخر تعديل للحضور", "Attendance last changed")}: {data.attendanceLastChanged.changedByName || "-"}
                {data.attendanceLastChanged.changedAt && ` · ${new Date(data.attendanceLastChanged.changedAt).toLocaleString(isAr ? "ar-EG" : "en-US")}`}
              </p>
            )}

            {records.length === 0 ? (
              <div className="py-6 text-center text-gray-500 text-sm">
                {tx("لا توجد سجلات حضور للطلاب", "No student attendance records found")}
              </div>
            ) : records.map((rec: any, idx: number) => {
              const studentName = rec.name || rec.student?.user?.name || rec.studentName || rec.user?.name || tx("طالب", "Student");
              const status = rec.attendanceStatus || rec.status || ((rec.isAttended ?? rec.attended) ? "attended" : "absent");
              return (
                <div key={rec.id || rec.studentId || idx} className="p-4 border border-gray-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{studentName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {tx("الحالة", "Status")}: <span className="font-medium">{status}</span>
                      {typeof rec.durationMinutes === "number" && ` · ${rec.durationMinutes.toFixed(1)} ${tx("دقيقة", "min")}`}
                    </p>
                    {(rec.joinTime || rec.leaveTime) && (
                      <p className="text-xs text-gray-500 mt-1" dir="ltr">
                        {rec.joinTime ? new Date(rec.joinTime).toLocaleString(isAr ? "ar-EG" : "en-US") : "-"}
                        {" — "}
                        {rec.leaveTime ? new Date(rec.leaveTime).toLocaleString(isAr ? "ar-EG" : "en-US") : "-"}
                      </p>
                    )}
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
