import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Award, Plus, Ban, Search, X } from "lucide-react";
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

interface CreateCertificatePayload {
  studentId: string;
  title_ar: string;
  title_en: string;
  track_ar: string;
  track_en: string;
  description_ar: string;
  description_en: string;
  grade: string;
  sheikhName: string;
  sheikhTitle: string;
  supervisorName: string;
  supervisorTitle: string;
  sanadChain: string[];
}

const emptyCertificate: Omit<CreateCertificatePayload, "studentId"> = {
  title_ar: "",
  title_en: "",
  track_ar: "",
  track_en: "",
  description_ar: "",
  description_en: "",
  grade: "",
  sheikhName: "",
  sheikhTitle: "",
  supervisorName: "",
  supervisorTitle: "",
  sanadChain: [],
};

export default function Certificates() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [certificate, setCertificate] = useState(emptyCertificate);
  const [sanadText, setSanadText] = useState("");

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
    mutationFn: async (payload: CreateCertificatePayload) => {
      const res = await api.post("/certificates", payload);
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم إصدار الشهادة بنجاح", "Certificate issued successfully"));
      queryClient.invalidateQueries({ queryKey: ["certificates"] });
      setShowIssueModal(false);
      setStudentId("");
      setCertificate(emptyCertificate);
      setSanadText("");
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
        <div className="fixed inset-0 !mt-0 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowIssueModal(false)}>
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-hidden shadow-2xl ring-1 ring-black/5 flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 px-6 sm:px-8 py-5 border-b border-gray-100 bg-gradient-to-b from-primary/[0.06] to-white">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{tx("إصدار شهادة لطالب", "Issue Certificate")}</h2>
                  <p className="text-xs text-gray-500 mt-1">{tx("أدخل بيانات الشهادة كما ستظهر في النسخة النهائية.", "Enter the details as they should appear on the certificate.")}</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowIssueModal(false)} aria-label={tx("إغلاق", "Close")} className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 sm:px-8 py-6 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{tx("الطالب", "Student")}</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              >
                <option value="">{tx("اختر الطالب...", "Select student...")}</option>
                {studentsList.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.user?.name || s.name || s.id}
                  </option>
                ))}
              </select>
            </div>
            <section className="space-y-3">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="text-sm font-bold text-gray-800">{tx("معلومات الشهادة", "Certificate Information")}</h3>
                <p className="text-xs text-gray-500 mt-1">{tx("العنوان والمسار والوصف باللغتين", "Titles, track, and description in both languages")}</p>
              </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ["title_ar", "عنوان الشهادة", "Certificate Title"],
                ["title_en", "عنوان الشهادة بالإنجليزية", "Certificate Title (English)"],
                ["track_ar", "المسار بالعربية", "Track (Arabic)"],
                ["track_en", "المسار بالإنجليزية", "Track (English)"],
              ] as const).map(([key, arLabel, enLabel]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{tx(arLabel, enLabel)}</label>
                  <input
                    value={certificate[key]}
                    onChange={(e) => setCertificate((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    dir={key.endsWith("_ar") ? "rtl" : "ltr"}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ["description_ar", "وصف الشهادة بالعربية", "Description (Arabic)"],
                ["description_en", "وصف الشهادة بالإنجليزية", "Description (English)"],
              ] as const).map(([key, arLabel, enLabel]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{tx(arLabel, enLabel)}</label>
                  <textarea
                    rows={2}
                    value={certificate[key]}
                    onChange={(e) => setCertificate((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    dir={key.endsWith("_ar") ? "rtl" : "ltr"}
                  />
                </div>
              ))}
            </div>
            </section>
            <section className="space-y-3">
              <div className="border-b border-gray-100 pb-2">
                <h3 className="text-sm font-bold text-gray-800">{tx("بيانات الاعتماد", "Recognition Details")}</h3>
                <p className="text-xs text-gray-500 mt-1">{tx("التقدير وأسماء الشيخ والمشرف", "Grade and the names and titles of the Sheikh and supervisor")}</p>
              </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {([
                ["grade", "التقدير", "Grade"],
                ["sheikhName", "اسم الشيخ", "Sheikh Name"],
                ["sheikhTitle", "صفة الشيخ", "Sheikh Title"],
                ["supervisorName", "اسم المشرف", "Supervisor Name"],
                ["supervisorTitle", "صفة المشرف", "Supervisor Title"],
              ] as const).map(([key, arLabel, enLabel]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{tx(arLabel, enLabel)}</label>
                  <input
                    value={certificate[key]}
                    onChange={(e) => setCertificate((current) => ({ ...current, [key]: e.target.value }))}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                  />
                </div>
              ))}
            </div>
            </section>
            <section className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-gray-800">{tx("سند الإجازة", "Sanad Chain")}</h3>
                <p className="text-xs text-gray-500 mt-1">{tx("أضف كل اسم في سطر مستقل؛ ستُرسل الأسماء كقائمة مرتبة.", "Enter one name per line; names will be sent as an ordered list.")}</p>
              </div>
            <div>
              <textarea
                rows={3}
                value={sanadText}
                onChange={(e) => setSanadText(e.target.value)}
                placeholder={tx("اسم الشيخ الأول\nاسم الشيخ التالي", "First teacher\nNext teacher")}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              />
            </div>
            </section>
            </div>
            <div className="flex justify-end gap-2 px-6 sm:px-8 py-4 border-t border-gray-100 bg-white">
              <button onClick={() => setShowIssueModal(false)} className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
                {tx("إلغاء", "Cancel")}
              </button>
              <button
                disabled={!studentId || issueMutation.isPending}
                onClick={() => issueMutation.mutate({
                  studentId,
                  ...Object.fromEntries(
                    Object.entries(certificate).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value]),
                  ) as Omit<CreateCertificatePayload, "studentId" | "sanadChain">,
                  sanadChain: sanadText.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
                })}
                className="px-5 py-2.5 text-sm font-semibold btn-primary text-white rounded-xl shadow-sm hover:shadow transition disabled:opacity-50"
              >
                {issueMutation.isPending ? tx("جاري الإصدار...", "Issuing...") : tx("إصدار", "Issue")}
              </button>
            </div>
          </div>
        </div>
      )}

      {revokeTarget && (
        <div className="fixed inset-0 !mt-0 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setRevokeTarget(null)}>
          <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-7 space-y-5 shadow-2xl ring-1 ring-black/5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0"><Ban className="w-5 h-5" /></div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">{tx("إلغاء الشهادة", "Revoke Certificate")}</h2>
                <p className="text-sm text-gray-600 mt-1">
              {tx("ستبقى الشهادة في القائمة بحالة «ملغاة» ولن يتم التحقق منها لاحقاً.", "The certificate will remain listed as Revoked and cannot be verified.")}
                </p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("سبب الإلغاء", "Revocation Reason")}</label>
              <textarea
                rows={3}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder={tx("اكتب سبب إلغاء الشهادة...", "Enter reason for revoking...")}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 transition-colors"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setRevokeTarget(null)} className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
                {tx("تراجع", "Cancel")}
              </button>
              <button
                disabled={!revokeReason.trim() || revokeMutation.isPending}
                onClick={() => revokeMutation.mutate({ id: revokeTarget.id, reason: revokeReason.trim() })}
                className="px-5 py-2.5 text-sm font-semibold bg-red-600 text-white hover:bg-red-700 rounded-xl shadow-sm hover:shadow transition disabled:opacity-50"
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
