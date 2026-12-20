import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link2, Search } from "lucide-react";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import Pagination from "../../../components/ui/Pagination";

type LinkStatus = "pending" | "approved" | "rejected" | "all";
interface ParentLinkItem {
  id: string;
  parent?: { id: string; name?: string; email?: string };
  student?: { id: string; name?: string; email?: string };
  status: Exclude<LinkStatus, "all">;
  requestedAt?: string;
  respondedAt?: string | null;
  approvedByStudent?: boolean;
  approvalStaysWithStudent?: boolean;
}

export default function ParentLinks() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const [status, setStatus] = useState<LinkStatus>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["parent-links", status, search, page, limit],
    queryFn: async () => {
      const response = await api.get("/parents/links", {
        params: { status: status === "all" ? undefined : status, search: search || undefined, page, limit },
      });
      return response.data?.data ?? {};
    },
  });

  const links: ParentLinkItem[] = Array.isArray(data?.links) ? data.links : [];
  const summary = data?.summary || {};
  const pagination = data?.pagination || {};
  const statusLabel = (value: LinkStatus) => ({
    pending: tx("قيد الانتظار", "Pending"),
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
        <h1 className="text-2xl font-bold text-gray-900">{tx("روابط أولياء الأمور والطلاب", "Parent Student Links")}</h1>
        <p className="text-sm text-gray-500 mt-1">{tx("عرض طلبات الربط وحالاتها. الموافقة تتم من حساب الطالب.", "View link requests and their status. Students approve requests from their own accounts.")}</p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {([
          ["total", tx("الإجمالي", "Total"), "text-gray-900"],
          ["pending", tx("قيد الانتظار", "Pending"), "text-amber-700"],
          ["approved", tx("مقبول", "Approved"), "text-green-700"],
          ["rejected", tx("مرفوض", "Rejected"), "text-red-700"],
        ] as const).map(([key, label, color]) => (
          <div key={key} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color}`}>{summary[key] ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={tx("ابحث باسم ولي الأمر أو الطالب", "Search parent or student")} className="w-full ps-9 pe-4 py-2.5 border border-gray-200 rounded-xl" />
        </div>
        <select value={status} onChange={(event) => { setStatus(event.target.value as LinkStatus); setPage(1); }} className="px-4 py-2.5 border border-gray-200 rounded-xl bg-white">
          {(["all", "pending", "approved", "rejected"] as LinkStatus[]).map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-500">{tx("جاري تحميل روابط الحسابات...", "Loading account links...")}</div>
        ) : isError ? (
          <div className="p-12 text-center text-red-600">{tx("تعذر تحميل روابط الحسابات", "Failed to load account links")}</div>
        ) : links.length === 0 ? (
          <div className="p-12 text-center text-gray-500"><Link2 className="w-8 h-8 mx-auto mb-2 opacity-40" />{tx("لا توجد طلبات ربط", "No link requests found")}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-start">{tx("ولي الأمر", "Parent")}</th>
                  <th className="px-4 py-3 text-start">{tx("الطالب", "Student")}</th>
                  <th className="px-4 py-3 text-start">{tx("الحالة", "Status")}</th>
                  <th className="px-4 py-3 text-start">{tx("تاريخ الطلب", "Requested")}</th>
                  <th className="px-4 py-3 text-start">{tx("تاريخ الرد", "Responded")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {links.map((link) => (
                  <tr key={link.id}>
                    <td className="px-4 py-3"><p className="font-medium text-gray-900">{link.parent?.name || "—"}</p><p className="text-xs text-gray-500">{link.parent?.email}</p></td>
                    <td className="px-4 py-3"><p className="font-medium text-gray-900">{link.student?.name || "—"}</p><p className="text-xs text-gray-500">{link.student?.email}</p></td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${link.status === "pending" ? "bg-amber-50 text-amber-700" : link.status === "approved" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{statusLabel(link.status)}</span>
                      {link.approvalStaysWithStudent && <p className="text-xs text-gray-400 mt-1">{tx("قرار الموافقة لدى الطالب", "Approval remains with student")}</p>}
                      {link.approvedByStudent && <p className="text-xs text-green-700 mt-1">{tx("تمت الموافقة من الطالب", "Approved by student")}</p>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(link.requestedAt)}</td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(link.respondedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination currentPage={page} totalPages={pagination.totalPages || 0} totalItems={pagination.totalItems || 0} itemsPerPage={limit} onPageChange={setPage} />
      </div>
    </div>
  );
}
