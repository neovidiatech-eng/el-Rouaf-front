import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Scale, RefreshCw } from "lucide-react";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

interface WalletReconciliationItem {
  walletId: string;
  type: string;
  userId: string | null;
  storedBalance: number;
  ledgerBalance: number;
  difference: number;
  entryCount: number;
  agrees: boolean;
}

interface SessionCreditReconciliationItem {
  studentId: string;
  userId: string;
  storedCredits: number;
  ledgerCredits: number;
  difference: number;
  entryCount: number;
  agrees: boolean;
}

interface ReconciliationResponse {
  balanced?: boolean;
  wallets?: { checked: number; disagreements: WalletReconciliationItem[]; items: WalletReconciliationItem[] };
  sessionCredits?: { checked: number; disagreements: SessionCreditReconciliationItem[]; items: SessionCreditReconciliationItem[] };
  checkedAt?: string;
}

export default function Ledger() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);
  // const queryClient = useQueryClient();
  // const role = (localStorage.getItem("role") || sessionStorage.getItem("role") || "").toLowerCase();
  // const canAdjustLedger = ["super_admin", "superadmin", "super-admin"].includes(role);

  // const [showAdjustModal, setShowAdjustModal] = useState(false);
  // const [adjustmentTarget, setAdjustmentTarget] = useState<"wallet" | "account">("wallet");
  // const [walletId, setWalletId] = useState("");
  // const [account, setAccount] = useState("");
  // const [amount, setAmount] = useState("");
  // const [currency, setCurrency] = useState("EGP");
  // const [note, setNote] = useState("");
  // const [referenceType, setReferenceType] = useState("");
  // const [referenceId, setReferenceId] = useState("");
  // const [idempotencyKey, setIdempotencyKey] = useState("");
  // const [confirmed, setConfirmed] = useState(false);

  // const updateAdjustmentIntent = (setter: (value: string) => void, value: string) => {
  //   setter(value);
  //   setIdempotencyKey(crypto.randomUUID());
  // };

  // const openAdjustment = (target: "wallet" | "account", targetWalletId = "") => {
  //   setAdjustmentTarget(target);
  //   setWalletId(targetWalletId);
  //   setAccount("");
  //   setAmount("");
  //   setCurrency("EGP");
  //   setNote("");
  //   setReferenceType("");
  //   setReferenceId("");
  //   setConfirmed(false);
  //   setIdempotencyKey(crypto.randomUUID());
  //   setShowAdjustModal(true);
  // };

  const [activeTab, setActiveTab] = useState<"wallets" | "credits">("wallets");

  const { data, isLoading, refetch, isFetching } = useQuery<ReconciliationResponse>({
    queryKey: ["ledger-reconciliation"],
    queryFn: async () => {
      const res = await api.get("/ledger/reconciliation");
      return res.data?.data ?? res.data ?? {};
    },
  });

  // const adjustMutation = useMutation({
  //   mutationFn: async (payload: {
  //     walletId?: string;
  //     account?: string;
  //     amount: number;
  //     currency: string;
  //     note: string;
  //     referenceType: string;
  //     referenceId: string;
  //     idempotencyKey: string;
  //   }) => {
  //     const res = await api.post("/ledger/adjustment", payload);
  //     return res.data;
  //   },
  //   onSuccess: () => {
  //     message.success(tx("تم تنفيذ التعديل اليدوي بنجاح", "Ledger adjustment applied successfully"));
  //     queryClient.invalidateQueries({ queryKey: ["ledger-reconciliation"] });
  //     setShowAdjustModal(false);
  //     setWalletId("");
  //     setAccount("");
  //     setAmount("");
  //     setCurrency("EGP");
  //     setNote("");
  //     setReferenceType("");
  //     setReferenceId("");
  //     setIdempotencyKey("");
  //     setConfirmed(false);
  //   },
  //   onError: (err: any) => {
  //     message.error(err?.response?.data?.message || tx("فشل تنفيذ التعديل", "Failed to apply adjustment"));
  //   },
  // });

  const walletItems: WalletReconciliationItem[] = data?.wallets?.items ?? [];
  const creditItems: SessionCreditReconciliationItem[] = data?.sessionCredits?.items ?? [];
  const isBalanced = data?.balanced ?? true;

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
          {/*
           {canAdjustLedger && (
            <button
              onClick={() => openAdjustment("account")}
              className="flex items-center gap-2 px-5 py-2.5 btn-primary text-white rounded-xl font-medium text-sm"
            >
              <PlusCircle className="w-4 h-4" />
              {tx("تعديل يدوي في الدفتر", "Manual Adjustment")}
            </button>
          )}
          */}
         
        </div>
      </div>

      {/* Summary */}
      {!isLoading && data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500">{tx("حالة التوازن", "Balance Status")}</p>
            <p className={`text-lg font-bold mt-1 ${isBalanced ? "text-green-600" : "text-red-600"}`}>
              {isBalanced ? tx("متوازن", "Balanced") : tx("يوجد فروقات", "Discrepancies Found")}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500">{tx("المحافظ المفحوصة", "Wallets Checked")}</p>
            <p className="text-lg font-bold text-gray-900 mt-1">{data.wallets?.checked ?? walletItems.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500">{tx("أرصدة الحصص المفحوصة", "Session Credits Checked")}</p>
            <p className="text-lg font-bold text-gray-900 mt-1">
              {data.sessionCredits?.checked ?? creditItems.length}
              {(data.sessionCredits?.disagreements?.length ?? 0) > 0 && (
                <span className="text-xs text-red-600 font-medium ms-2">
                  ({data.sessionCredits?.disagreements?.length} {tx("فروقات", "disagreements")})
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab("wallets")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            activeTab === "wallets" ? "btn-primary text-white" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          }`}
        >
          {tx("المحافظ", "Wallets")} ({walletItems.length})
        </button>
        <button
          onClick={() => setActiveTab("credits")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            activeTab === "credits" ? "btn-primary text-white" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          }`}
        >
          {tx("أرصدة الحصص", "Session Credits")} ({creditItems.length})
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : activeTab === "wallets" ? (
          walletItems.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <Scale className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>{tx("لا توجد بيانات محافظ", "No wallet data available")}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-start">{tx("المحفظة / النوع", "Wallet / Type")}</th>
                    <th className="px-4 py-3 text-start">{tx("الرصيد المسجل", "Stored Balance")}</th>
                    <th className="px-4 py-3 text-start">{tx("رصيد الدفتر", "Ledger Balance")}</th>
                    <th className="px-4 py-3 text-start">{tx("الفرق", "Difference")}</th>
                    <th className="px-4 py-3 text-start">{tx("القيود", "Entries")}</th>
                    {/* {canAdjustLedger && <th className="px-4 py-3 text-start">{tx("إجراء", "Action")}</th>} */}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {walletItems.map((entry) => {
                    const diff = Number(entry.difference ?? 0);
                    return (
                      <tr key={entry.walletId} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900 capitalize">{entry.type}</p>
                          <p className="text-xs text-gray-400 font-mono">{entry.walletId.slice(0, 8)}…</p>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-800">{Number(entry.storedBalance ?? 0).toFixed(2)} EGP</td>
                        <td className="px-4 py-3 font-medium text-gray-800">{Number(entry.ledgerBalance ?? 0).toFixed(2)} EGP</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                              entry.agrees ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                            }`}
                          >
                            {diff.toFixed(2)} EGP
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{entry.entryCount}</td>
                        {/* {canAdjustLedger && (
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => openAdjustment("wallet", entry.walletId)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/15 transition-colors"
                              title={tx("تعديل رصيد هذه المحفظة", "Adjust this wallet")}
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              {tx("تعديل", "Adjust")}
                            </button>
                          </td>
                        )} */}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : creditItems.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <Scale className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>{tx("لا توجد بيانات أرصدة حصص", "No session credits data available")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                <tr>
                  <th className="px-4 py-3 text-start">{tx("معرّف الطالب", "Student ID")}</th>
                  <th className="px-4 py-3 text-start">{tx("الرصيد المسجل", "Stored Credits")}</th>
                  <th className="px-4 py-3 text-start">{tx("رصيد الدفتر", "Ledger Credits")}</th>
                  <th className="px-4 py-3 text-start">{tx("الفرق", "Difference")}</th>
                  <th className="px-4 py-3 text-start">{tx("القيود", "Entries")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {creditItems.map((entry) => {
                  const diff = Number(entry.difference ?? 0);
                  return (
                    <tr key={entry.studentId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-700">{entry.studentId}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{entry.storedCredits}</td>
                      <td className="px-4 py-3 font-medium text-gray-800">{entry.ledgerCredits}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            entry.agrees ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                          }`}
                        >
                          {diff}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{entry.entryCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* {showAdjustModal && (
        <div className="fixed inset-0 !mt-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowAdjustModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-900">{tx("تعديل يدوي في دفتر الأستاذ", "Manual Ledger Adjustment")}</h2>
            <p className="text-xs text-gray-500">{tx("اختر جهة واحدة فقط لاستهدافها في القيد.", "Choose one side of the adjustment to target.")}</p>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
              {(["wallet", "account"] as const).map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => {
                    if (adjustmentTarget !== target) setIdempotencyKey(crypto.randomUUID());
                    setAdjustmentTarget(target);
                  }}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    adjustmentTarget === target ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {target === "wallet" ? tx("محفظة", "Wallet") : tx("حساب دفتر", "Ledger Account")}
                </button>
              ))}
            </div>
            {adjustmentTarget === "wallet" ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{tx("معرّف المحفظة", "Wallet ID")}</label>
                <input value={walletId} onChange={(e) => updateAdjustmentIntent(setWalletId, e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm" dir="ltr" />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{tx("حساب دفتر الأستاذ", "Ledger Account")}</label>
                <select value={account} onChange={(e) => updateAdjustmentIntent(setAccount, e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm" dir="ltr">
                  <option value="">{tx("اختر الحساب...", "Select an account...")}</option>
                  <option value="platform">platform</option>
                  <option value="payouts_pending">payouts_pending</option>
                </select>
                <p className="text-xs text-gray-400 mt-1">{tx("لا يمكن اختيار external كجهة مستهدفة.", "external cannot be selected as the target account.")}</p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("المبلغ (موجب أو سالب)", "Amount (positive or negative)")}</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => updateAdjustmentIntent(setAmount, e.target.value)}
                placeholder="100"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("العملة", "Currency")}</label>
              <input value={currency} onChange={(e) => updateAdjustmentIntent(setCurrency, e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm" dir="ltr" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{tx("ملاحظة التعديل", "Adjustment Note")}</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => updateAdjustmentIntent(setNote, e.target.value)}
                placeholder={tx("اكتب سبب التعديل اليدوي...", "Enter reason for manual adjustment...")}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{tx("نوع المرجع", "Reference Type")}</label>
                <input value={referenceType} onChange={(e) => updateAdjustmentIntent(setReferenceType, e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{tx("معرّف المرجع", "Reference ID")}</label>
                <input value={referenceId} onChange={(e) => updateAdjustmentIntent(setReferenceId, e.target.value)} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm" dir="ltr" />
              </div>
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
                disabled={
                  (adjustmentTarget === "wallet" ? !walletId.trim() : !account) ||
                  !amount || !Number.isFinite(Number(amount)) || !currency.trim() || !note.trim() ||
                  !referenceType.trim() || !referenceId.trim() || !confirmed || adjustMutation.isPending
                }
                onClick={() =>
                  adjustMutation.mutate({
                    walletId: adjustmentTarget === "wallet" ? walletId.trim() : undefined,
                    account: adjustmentTarget === "account" ? account : undefined,
                    amount: Number(amount),
                    currency: currency.trim(),
                    note: note.trim(),
                    referenceType: referenceType.trim(),
                    referenceId: referenceId.trim(),
                    idempotencyKey,
                  })
                }
                className="px-5 py-2 text-sm btn-primary text-white rounded-xl disabled:opacity-50"
              >
                {adjustMutation.isPending ? tx("جاري التنفيذ...", "Applying...") : tx("تأكيد التعديل", "Apply Adjustment")}
              </button>
            </div>
          </div>
        </div>
      )} */}
    </div>
  );
}
