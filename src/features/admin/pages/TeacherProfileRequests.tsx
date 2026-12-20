import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock3, Search, X } from "lucide-react";
import { message } from "antd";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import Pagination from "../../../components/ui/Pagination";
import { hasPermission } from "../../../utils/auth";

type ReviewStatus = "pending" | "approved" | "rejected" | "all";
interface ProfileChange {
  field: string;
  from?: unknown;
  to?: unknown;
}
interface ProfileRequest {
  id: string;
  status: Exclude<ReviewStatus, "all">;
  teacher?: { id: string; name?: string; email?: string };
  changes?: ProfileChange[];
  fields?: string[];
  previous?: Record<string, unknown>;
  submittedAt?: string;
  reviewedAt?: string | null;
  adminNotes?: string | null;
}

const displayValue = (value: unknown) => {
  if (value == null || value === "") return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
};

export default function TeacherProfileRequests() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();
  const canReview = hasPermission("teachers", "update");
  const [status, setStatus] = useState<ReviewStatus>("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [activeRequest, setActiveRequest] = useState<ProfileRequest | null>(null);
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");
  const [adminNotes, setAdminNotes] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["teacher-profile-requests", status, search, page, limit],
    queryFn: async () => {
      const response = await api.get("/teacher/profile/requests", {
        params: { status, search: search || undefined, page, limit },
      });
      return response.data?.data ?? {};
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, nextStatus, notes }: { id: string; nextStatus: "approved" | "rejected"; notes: string }) =>
      (await api.patch(`/teacher/profile/requests/${id}`, { status: nextStatus, adminNotes: notes })).data,
    onSuccess: () => {
      message.success(tx("تمت مراجعة الطلب", "Profile request reviewed"));
      queryClient.invalidateQueries({ queryKey: ["teacher-profile-requests"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-profile"] });
      setActiveRequest(null);
      setAdminNotes("");
    },
    onError: (error: any) => {
      if (error?.response?.status === 409 || error?.response?.data?.code === "PROFILE_REQUEST_ALREADY_REVIEWED") {
        message.warning(tx("تمت مراجعة هذا الطلب مسبقاً. تم تحديث القائمة.", "This request was already reviewed. The list has been refreshed."));
        queryClient.invalidateQueries({ queryKey: ["teacher-profile-requests"] });
        setActiveRequest(null);
        return;
      }
      message.error(error?.response?.data?.message || tx("تعذرت مراجعة الطلب", "Could not review request"));
    },
  });

  const requests: ProfileRequest[] = Array.isArray(data?.requests) ? data.requests : [];
  const pagination = data?.pagination || {};
  const statusLabel = (value: ReviewStatus) => ({
    pending: tx("قيد المراجعة", "Pending"),
    approved: tx("مقبول", "Approved"),
    rejected: tx("مرفوض", "Rejected"),
    all: tx("كل الحالات", "All statuses"),
  })[value];
  const formatDate = (value?: string | null) => value
    ? new Date(value).toLocaleString(isAr ? "ar-EG" : "en-US")
    : "—";

  return (
    <div className="p-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <header>
        <h1 className="text-2xl font-bold text-gray-900">{tx("طلبات تعديل ملفات المعلمين", "Teacher Profile Requests")}</h1>
        <p className="text-sm text-gray-500 mt-1">{tx("راجع التعديلات المقترحة على ملفات المعلمين", "Review proposed teacher profile changes")}</p>
      </header>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={tx("ابحث باسم المعلم أو البريد", "Search teacher name or email")} className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl" />
        </div>
        <select value={status} onChange={(event) => { setStatus(event.target.value as ReviewStatus); setPage(1); }} className="px-4 py-2.5 border border-gray-200 rounded-xl bg-white">
          {(["pending", "approved", "rejected", "all"] as ReviewStatus[]).map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500">{tx("جاري تحميل الطلبات...", "Loading requests...")}</div>
        ) : isError ? (
          <div className="p-12 text-center text-red-600">{tx("تعذر تحميل الطلبات", "Failed to load requests")}</div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center text-gray-500">{tx("لا توجد طلبات", "No profile requests found")}</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {requests.map((request) => (
              <article key={request.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-gray-900">{request.teacher?.name || "—"}</h2>
                    <p className="text-sm text-gray-500">{request.teacher?.email || "—"}</p>
                    <p className="text-xs text-gray-400 mt-1">{tx("أُرسل", "Submitted")}: {formatDate(request.submittedAt)}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${request.status === "pending" ? "bg-amber-50 text-amber-700" : request.status === "approved" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                    {statusLabel(request.status)}
                  </span>
                </div>
                <div className="space-y-2">
                  {(request.changes || []).map((change, index) => (
                    <div key={`${change.field}-${index}`} className="grid grid-cols-1 md:grid-cols-3 gap-2 bg-gray-50 rounded-xl p-3 text-sm">
                      <span className="font-medium text-gray-700">{change.field}</span>
                      <span className="text-gray-500 break-words"><span className="text-xs">{tx("السابق", "Previous")}: </span>{displayValue(change.from)}</span>
                      <span className="text-gray-900 break-words"><span className="text-xs text-gray-500">{tx("المقترح", "Proposed")}: </span>{displayValue(change.to)}</span>
                    </div>
                  ))}
                </div>
                {request.adminNotes && <p className="text-sm text-gray-600">{tx("ملاحظات الإدارة", "Admin notes")}: {request.adminNotes}</p>}
                {request.status === "pending" && canReview && (
                  <div className="flex gap-2">
                    <button onClick={() => { setActiveRequest(request); setDecision("approved"); setAdminNotes(""); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 text-sm"><Check className="w-4 h-4" />{tx("موافقة", "Approve")}</button>
                    <button onClick={() => { setActiveRequest(request); setDecision("rejected"); setAdminNotes(""); }} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 text-sm"><X className="w-4 h-4" />{tx("رفض", "Reject")}</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
        <Pagination currentPage={page} totalPages={pagination.totalPages || 0} totalItems={pagination.totalItems || 0} itemsPerPage={limit} onPageChange={setPage} />
      </div>

      {activeRequest && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setActiveRequest(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center gap-2"><Clock3 className="w-5 h-5 text-primary" /><h2 className="font-bold text-lg">{decision === "approved" ? tx("موافقة على الطلب", "Approve request") : tx("رفض الطلب", "Reject request")}</h2></div>
            <p className="text-sm text-gray-600">{activeRequest.teacher?.name}</p>
            <label className="block text-sm font-medium text-gray-700">{tx("ملاحظات الإدارة", "Admin notes")}</label>
            <textarea maxLength={1000} rows={4} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} className="w-full border border-gray-200 rounded-xl p-3" />
            <p className="text-xs text-gray-400 text-end">{adminNotes.length}/1000</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setActiveRequest(null)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">{tx("إلغاء", "Cancel")}</button>
              <button disabled={reviewMutation.isPending} onClick={() => reviewMutation.mutate({ id: activeRequest.id, nextStatus: decision, notes: adminNotes.trim() })} className={`px-4 py-2 rounded-lg text-white disabled:opacity-50 ${decision === "approved" ? "bg-green-600" : "bg-red-600"}`}>
                {reviewMutation.isPending ? tx("جاري الحفظ...", "Saving...") : tx("تأكيد", "Confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
