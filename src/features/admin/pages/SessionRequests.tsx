import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle, XCircle } from "lucide-react";
import { message } from "antd";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

interface SessionRequestItem {
  id: string;
  student?: { user?: { name: string; email?: string } };
  teacher?: { user?: { name: string; email?: string } };
  subject?: { name_ar?: string; name_en?: string };
  requestedDate?: string;
  startTime?: string;
  notes?: string;
  reason?: string;
  status: string;
  createdAt: string;
}

export default function SessionRequests() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();

  const [rejectTarget, setRejectTarget] = useState<SessionRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["session-requests-all"],
    queryFn: async () => {
      const res = await api.get("/session-requests/all");
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.requests ?? raw?.items ?? [];
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.patch(`/session-requests/${id}/approve`);
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم اعتماد طلب الجلسة", "Session request approved"));
      queryClient.invalidateQueries({ queryKey: ["session-requests-all"] });
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل اعتماد الطلب", "Failed to approve request"));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await api.patch(`/session-requests/${id}/reject`, { reason });
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم رفض طلب الجلسة", "Session request rejected"));
      queryClient.invalidateQueries({ queryKey: ["session-requests-all"] });
      setRejectTarget(null);
      setRejectReason("");
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل رفض الطلب", "Failed to reject request"));
    },
  });

  const requests: SessionRequestItem[] = Array.isArray(data) ? data : [];

  return (
    <div className="p-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{tx("طلبات الجلسات", "Session Requests")}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {tx("مراجعة واعتماد أو رفض طلبات الجلسات", "Review, approve, or reject session requests")}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <CalendarClock className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{tx("لا توجد طلبات جلسات", "No session requests found")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-start">{tx("الطالب", "Student")}</th>
                  <th className="px-4 py-3 text-start">{tx("المعلم", "Teacher")}</th>
                  <th className="px-4 py-3 text-start">{tx("الموعد المطلوب", "Requested Time")}</th>
                  <th className="px-4 py-3 text-start">{tx("الحالة", "Status")}</th>
                  <th className="px-4 py-3 text-start">{tx("الإجراءات", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.map((req) => {
                  const statusLower = req.status?.toLowerCase();
                  return (
                    <tr key={req.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{req.student?.user?.name || "—"}</td>
                      <td className="px-4 py-3 text-gray-700">{req.teacher?.user?.name || "—"}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {req.requestedDate || new Date(req.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                        {req.startTime ? ` · ${req.startTime}` : ""}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                            statusLower === "approved"
                              ? "bg-green-100 text-green-700"
                              : statusLower === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {statusLower === "approved"
                            ? tx("مقبول", "Approved")
                            : statusLower === "rejected"
                            ? tx("مرفوض", "Rejected")
                            : tx("قيد الانتظار", "Pending")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {statusLower === "pending" && (
                          <div className="flex items-center gap-2">
                            <button
                              disabled={approveMutation.isPending}
                              onClick={() => approveMutation.mutate(req.id)}
                              className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg"
                              title={tx("اعتماد", "Approve")}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setRejectTarget(req);
                                setRejectReason("");
                              }}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                              title={tx("رفض", "Reject")}
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {rejectTarget && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setRejectTarget(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">{tx("رفض طلب الجلسة", "Reject Session Request")}</h2>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={tx("اكتب سبب الرفض...", "Enter rejection reason...")}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejectTarget(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tx("إلغاء", "Cancel")}
              </button>
              <button
                disabled={!rejectReason.trim() || rejectMutation.isPending}
                onClick={() => rejectMutation.mutate({ id: rejectTarget.id, reason: rejectReason.trim() })}
                className="px-5 py-2 text-sm bg-red-600 text-white hover:bg-red-700 rounded-xl disabled:opacity-50"
              >
                {rejectMutation.isPending ? tx("جاري الرفض...", "Rejecting...") : tx("تأكيد الرفض", "Confirm Reject")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
