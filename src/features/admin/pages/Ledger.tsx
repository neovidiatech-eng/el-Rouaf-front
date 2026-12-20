import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Scale, PlusCircle, RefreshCw } from "lucide-react";
import { message } from "antd";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

interface LedgerEntry {
  walletId?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  recordedBalance?: number;
  calculatedBalance?: number;
  difference?: number;
  currency?: string;
}

export default function Ledger() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  const queryClient = useQueryClient();

  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [targetUserId, setTargetUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["ledger-reconciliation"],
    queryFn: async () => {
      const res = await api.get("/ledger/reconciliation");
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.wallets ?? raw?.items ?? [];
    },
  });

  const adjustMutation = useMutation({
    mutationFn: async (payload: { userId?: string; amount: number; reason: string }) => {
      const res = await api.post("/ledger/adjustment", payload);
      return res.data;
    },
    onSuccess: () => {
      message.success(tx("تم تنفيذ التعديل اليدوي بنجاح", "Ledger adjustment applied successfully"));
      queryClient.invalidateQueries({ queryKey: ["ledger-reconciliation"] });
      setShowAdjustModal(false);
      setTargetUserId("");
      setAmount("");
      setReason("");
      setConfirmed(false);
    },
    onError: (err: any) => {
      message.error(err?.response?.data?.message || tx("فشل تنفيذ التعديل", "Failed to apply adjustment"));
    },
  });

  const entries: LedgerEntry[] = Array.isArray(data) ? data : [];

  return (
    <div className="p-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tx("مطابقة دفتر الأستاذ", "Ledger Reconciliation")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {tx("مراجعة أرصدة المحافظ والفروقات وتنفيذ التعديلات اليدوية", "Audit wallet balances, discrepancies, and apply manual adjustments")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-300 bg-white rounded-xl text-sm font-medium hover:bg-gray-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            {tx("تحديث", "Refresh")}
          </button>
          <button
            onClick={() => setShowAdjustModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 btn-primary text-white rounded-xl font-medium text-sm"
          >
            <PlusCircle className="w-4 h-4" />
            {tx("تعديل يدوي في الدفتر", "Manual Adjustment")}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : entries.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <Scale className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{tx("لا توجد بيانات مطابقة حالياً", "No reconciliation data available")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-start">{tx("المستخدم / المحفظة", "User / Wallet")}</th>
                  <th className="px-4 py-3 text-start">{tx("الرصيد المسجل", "Recorded Balance")}</th>
                  <th className="px-4 py-3 text-start">{tx("الرصيد المحسوب", "Calculated Balance")}</th>
                  <th className="px-4 py-3 text-start">{tx("الفرق", "Difference")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {entries.map((entry, idx) => {
                  const diff = Number(entry.difference ?? 0);
                  return (
                    <tr key={entry.walletId || entry.userId || idx} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{entry.userName || entry.walletId || "—"}</p>
                        {entry.userEmail && <p className="text-xs text-gray-400">{entry.userEmail}</p>}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {Number(entry.recordedBalance ?? 0).toFixed(2)} {entry.currency || "EGP"}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">
                        {Number(entry.calculatedBalance ?? 0).toFixed(2)} {entry.currency || "EGP"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            diff === 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                          }`}
                        >
                          {diff.toFixed(2)} {entry.currency || "EGP"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAdjustModal && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowAdjustModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">{tx("تعديل يدوي في دفتر الأستاذ", "Manual Ledger Adjustment")}</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {tx("معرّف المستخدم / المحفظة (اختياري)", "User / Wallet ID (optional)")}
              </label>
              <input
                type="text"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("المبلغ (موجب أو سالب)", "Amount (positive or negative)")}</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="100"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("السبب", "Reason")}</label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={tx("اكتب سبب التعديل اليدوي...", "Enter reason for manual adjustment...")}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>{tx("أؤكد صحة البيانات وأن هذا التعديل نهائي", "I confirm this adjustment is accurate")}</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowAdjustModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl">
                {tx("إلغاء", "Cancel")}
              </button>
              <button
                disabled={!amount || !reason.trim() || !confirmed || adjustMutation.isPending}
                onClick={() =>
                  adjustMutation.mutate({
                    userId: targetUserId.trim() || undefined,
                    amount: Number(amount),
                    reason: reason.trim(),
                  })
                }
                className="px-5 py-2 text-sm btn-primary text-white rounded-xl disabled:opacity-50"
              >
                {adjustMutation.isPending ? tx("جاري التنفيذ...", "Applying...") : tx("تأكيد التعديل", "Apply Adjustment")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
