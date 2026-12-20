import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Award, Plus, Ban, Search } from "lucide-react";
import { message } from "antd";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import { useStudents } from "../hooks/useStudents";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

interface CertificateItem {
  id: string;
  title?: string | null;
  title_ar?: string | null;
  title_en?: string | null;
  track_ar?: string | null;
  track_en?: string | null;
  courseName?: string;
  certificateNumber?: string;
  studentId?: string;
  student?: { id: string; user?: { name: string; email: string } };
  user?: { name: string; email: string };
  status: string;
  revokedAt?: string | null;
  revokeReason?: string | null;
  issueDate?: string | null;
  pdfUrl?: string | null;
  verificationUrl?: string | null;
  createdAt: string;
}

export default function Certificates() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  const [revokeTarget, setRevokeTarget] = useState<CertificateItem | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  const { data: studentsRes } = useStudents({ limit: 100 });
  const studentsList = studentsRes?.data?.studentsData || [];

  const { data, isLoading } = useQuery({
    queryKey: ["certificates"],
    queryFn: async () => {
      const res = await api.get("/certificates");
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.certificates ?? raw?.items ?? [];
    },
  });

  const issueMutation = useMutation({
    mutationFn: async (payload: { studentId: string; title: string; notes?: string }) => {
      const res = await api.post("/certificates", payload);
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم إصدار الشهادة بنجاح", "Certificate issued successfully"));
      queryClient.invalidateQueries({ queryKey: ["certificates"] });
      setShowIssueModal(false);
      setStudentId("");
      setTitle("");
      setNotes("");
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل إصدار الشهادة", "Failed to issue certificate"));
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await api.patch(`/certificates/${id}/revoke`, { reason });
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم إلغاء الشهادة", "Certificate revoked"));
      queryClient.invalidateQueries({ queryKey: ["certificates"] });
      setRevokeTarget(null);
      setRevokeReason("");
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل إلغاء الشهادة", "Failed to revoke certificate"));
    },
  });

  const certificates: CertificateItem[] = Array.isArray(data) ? data : [];
  const filtered = certificates.filter((cert) => {
    const name = cert.student?.user?.name || cert.user?.name || "";
    const certTitle = isAr
      ? cert.title_ar || cert.title_en || cert.track_ar || cert.track_en || cert.title || cert.courseName || ""
      : cert.title_en || cert.title_ar || cert.track_en || cert.track_ar || cert.title || cert.courseName || "";
    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      certTitle.toLowerCase().includes(search.toLowerCase()) ||
      cert.certificateNumber?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="p-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tx("الشهادات", "Certificates")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {tx("إصدار الشهادات للطلاب ومتابعتها وإلغاؤها عند الحاجة", "Issue, track, and revoke student certificates")}
          </p>
        </div>
        <button
          onClick={() => setShowIssueModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 btn-primary text-white rounded-xl font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          {tx("إصدار شهادة", "Issue Certificate")}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tx("بحث باسم الطالب أو الشهادة...", "Search by student or certificate...")}
            className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <Award className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{tx("لا توجد شهادات بعد", "No certificates found")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-start">{tx("الطالب", "Student")}</th>
                  <th className="px-4 py-3 text-start">{tx("عنوان الشهادة", "Certificate Title")}</th>
                  <th className="px-4 py-3 text-start">{tx("تاريخ الإصدار", "Issued At")}</th>
                  <th className="px-4 py-3 text-start">{tx("الحالة", "Status")}</th>
                  <th className="px-4 py-3 text-start">{tx("الإجراءات", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((cert) => {
                  const isRevoked = cert.status?.toLowerCase() === "revoked" || Boolean(cert.revokedAt);
                  const studentName = cert.student?.user?.name || cert.user?.name || "—";
                  const certificateTitle = isAr
                    ? cert.title_ar || cert.title_en || cert.track_ar || cert.track_en || cert.title || cert.courseName || "—"
                    : cert.title_en || cert.title_ar || cert.track_en || cert.track_ar || cert.title || cert.courseName || "—";
                  return (
                    <tr key={cert.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{studentName}</td>
                      <td className="px-4 py-3 text-gray-700">
                        <div>{certificateTitle}</div>
                        {cert.certificateNumber && (
                          <div className="mt-1 text-xs text-gray-400" dir="ltr">{cert.certificateNumber}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(cert.issueDate || cert.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                            isRevoked ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                          }`}
                        >
                          {isRevoked ? tx("ملغاة", "Revoked") : tx("سارية", "Active")}
                        </span>
                        {cert.revokeReason && (
                          <p className="text-xs text-gray-400 mt-1">{cert.revokeReason}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {!isRevoked && (
                          <button
                            onClick={() => {
                              setRevokeTarget(cert);
                              setRevokeReason("");
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {tx("إلغاء", "Revoke")}
                          </button>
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

      {showIssueModal && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowIssueModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">{tx("إصدار شهادة لطالب", "Issue Certificate")}</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("الطالب", "Student")}</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              >
                <option value="">{tx("اختر الطالب...", "Select student...")}</option>
                {studentsList.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.user?.name || s.name || s.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("عنوان الشهادة", "Title")}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tx("مثال: شهادة إتمام جزء عم", "e.g. Course Completion Certificate")}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("ملاحظات (اختياري)", "Notes (optional)")}</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowIssueModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tx("إلغاء", "Cancel")}
              </button>
              <button
                disabled={!studentId || !title.trim() || issueMutation.isPending}
                onClick={() => issueMutation.mutate({ studentId, title: title.trim(), notes: notes.trim() || undefined })}
                className="px-5 py-2 text-sm btn-primary text-white rounded-xl disabled:opacity-50"
              >
                {issueMutation.isPending ? tx("جاري الإصدار...", "Issuing...") : tx("إصدار", "Issue")}
              </button>
            </div>
          </div>
        </div>
      )}

      {revokeTarget && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setRevokeTarget(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">{tx("إلغاء الشهادة", "Revoke Certificate")}</h2>
            <p className="text-sm text-gray-600">
              {tx("ستبقى الشهادة في القائمة بحالة «ملغاة» ولن يتم التحقق منها لاحقاً.", "The certificate will remain listed as Revoked and cannot be verified.")}
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("سبب الإلغاء", "Revocation Reason")}</label>
              <textarea
                rows={3}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder={tx("اكتب سبب إلغاء الشهادة...", "Enter reason for revoking...")}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setRevokeTarget(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tx("تراجع", "Cancel")}
              </button>
              <button
                disabled={!revokeReason.trim() || revokeMutation.isPending}
                onClick={() => revokeMutation.mutate({ id: revokeTarget.id, reason: revokeReason.trim() })}
                className="px-5 py-2 text-sm bg-red-600 text-white hover:bg-red-700 rounded-xl disabled:opacity-50"
              >
                {revokeMutation.isPending ? tx("جاري الإلغاء...", "Revoking...") : tx("تأكيد الإلغاء", "Confirm Revoke")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
