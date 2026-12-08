import { useMemo, useState } from "react";
import { CheckCircle2, ShoppingCart, XCircle } from "lucide-react";
import CustomSelect from "../../../components/ui/CustomSelect";
import Pagination from "../../../components/ui/Pagination";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";
import { COURSE_ORDER_STATUSES, CourseOrder, CourseOrderStatus } from "../../../types/course";
import { useCourseOrders, useUpdateCourseOrderStatus } from "../hooks/useCourseOrders";
import { useCourses } from "../hooks/useCourses";
import { ORDER_STATUS_LABELS, ORDER_STATUS_STYLES, courseTitle, formatPrice, inputClass, useTx } from "./LMSCourses/courseUtils";
import ModalShell, { FieldLabel } from "./LMSCourses/components/ModalShell";

const PAGE_SIZE = 10;

export default function CourseOrders() {
  const { tx, language, isAr } = useTx();
  const [status, setStatus] = useState<CourseOrderStatus | undefined>("PENDING");
  const [page, setPage] = useState(1);
  const [review, setReview] = useState<{ order: CourseOrder; decision: "approved" | "rejected" } | null>(null);

  const { data, isLoading } = useCourseOrders({ status, page, limit: PAGE_SIZE });
  // Order items only carry courseId, so titles come from the course list (see backend notes).
  const { data: coursesResponse } = useCourses({ limit: 100 });

  const orders = data?.data?.orders ?? [];
  const total = data?.data?.pagination?.total ?? 0;

  const courseTitles = useMemo(
    () => new Map((coursesResponse?.data?.courses ?? []).map((course) => [course.id, courseTitle(course, language)])),
    [coursesResponse, language],
  );

  return (
    <div className="space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{tx("طلبات شراء الكورسات", "Course orders")}</h1>
          <p className="text-gray-500 text-sm mt-1">{tx("مراجعة طلبات الشراء والموافقة عليها أو رفضها", "Review, approve or reject course purchase requests")}</p>
        </div>
        <div className="w-56">
          <CustomSelect
            allowClear
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
            placeholder={tx("كل الحالات", "All statuses")}
            options={COURSE_ORDER_STATUSES.map((value) => ({ value, label: tx(ORDER_STATUS_LABELS[value].ar, ORDER_STATUS_LABELS[value].en) }))}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <ShoppingCart className="w-14 h-14 mx-auto mb-3 opacity-30" />
          <p>{tx("لا توجد طلبات", "No orders")}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-600">
              <tr>
                <th className="text-start px-4 py-3">{tx("الطالب", "Student")}</th>
                <th className="text-start px-4 py-3">{tx("الكورسات", "Courses")}</th>
                <th className="text-start px-4 py-3">{tx("الإجمالي", "Total")}</th>
                <th className="text-start px-4 py-3">{tx("الدفع", "Payment")}</th>
                <th className="text-start px-4 py-3">{tx("الحالة", "Status")}</th>
                <th className="text-start px-4 py-3">{tx("التاريخ", "Date")}</th>
                <th className="text-start px-4 py-3">{tx("إجراءات", "Actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{order.user?.name}</p>
                    <p className="text-xs text-gray-400">{order.user?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-0.5">
                      {order.items.map((item) => (
                        <li key={item.id} className="text-gray-700">
                          {courseTitles.get(item.courseId) ?? item.courseId.slice(0, 8)}
                          <span className="text-xs text-gray-400"> · {formatPrice(item.price, order.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    {formatPrice(order.total, order.currency)}
                    {Number(order.discount) > 0 && (
                      <p className="text-xs font-normal text-green-600">
                        -{formatPrice(order.discount, order.currency)} {order.couponCode && `(${order.couponCode})`}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    <p>{order.paymentMethod ?? "—"}</p>
                    {order.bankReference && <p className="text-xs text-gray-400">{tx("مرجع", "Ref")}: {order.bankReference}</p>}
                    {order.receiptUrl && (
                      <a href={order.receiptUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">
                        {tx("الإيصال", "Receipt")}
                      </a>
                    )}
                    {order.notes && <p className="text-xs text-gray-500 mt-1">“{order.notes}”</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${ORDER_STATUS_STYLES[order.status]}`}>
                      {tx(ORDER_STATUS_LABELS[order.status].ar, ORDER_STATUS_LABELS[order.status].en)}
                    </span>
                    {order.adminNotes && <p className="text-xs text-gray-500 mt-1">{order.adminNotes}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    {order.status === "PENDING" ? (
                      <div className="flex gap-1">
                        <button
                          onClick={() => setReview({ order, decision: "approved" })}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-green-50 text-green-700 hover:bg-green-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> {tx("قبول", "Approve")}
                        </button>
                        <button
                          onClick={() => setReview({ order, decision: "rejected" })}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-red-50 text-red-700 hover:bg-red-100"
                        >
                          <XCircle className="w-3.5 h-3.5" /> {tx("رفض", "Reject")}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {total > PAGE_SIZE && (
        <Pagination
          currentPage={page}
          totalPages={Math.ceil(total / PAGE_SIZE)}
          totalItems={total}
          itemsPerPage={PAGE_SIZE}
          onPageChange={setPage}
        />
      )}

      {review && <ReviewOrderModal order={review.order} decision={review.decision} onClose={() => setReview(null)} />}
    </div>
  );
}

function ReviewOrderModal({
  order,
  decision,
  onClose,
}: {
  order: CourseOrder;
  decision: "approved" | "rejected";
  onClose: () => void;
}) {
  const { tx } = useTx();
  const updateStatus = useUpdateCourseOrderStatus();
  const [adminNotes, setAdminNotes] = useState("");
  const approving = decision === "approved";

  return (
    <ModalShell
      title={approving ? tx("قبول الطلب", "Approve order") : tx("رفض الطلب", "Reject order")}
      onClose={onClose}
      isSaving={updateStatus.isPending}
      submitLabel={approving ? tx("قبول", "Approve") : tx("رفض", "Reject")}
      onSubmit={() => updateStatus.mutate({ id: order.id, status: decision, adminNotes: adminNotes.trim() || null }, { onSuccess: onClose })}
    >
      <p className="text-sm text-gray-600 text-start">
        {approving
          ? tx("سيتم تسجيل الطالب في الكورسات الموجودة بالطلب.", "The student will be enrolled in the order's courses.")
          : tx("لن يتم تسجيل الطالب في الكورسات.", "The student will not be enrolled.")}{" "}
        <strong>
          {order.user?.name} · {formatPrice(order.total, order.currency)}
        </strong>
      </p>
      <div>
        <FieldLabel>{tx("ملاحظات الإدارة (اختياري)", "Admin notes (optional)")}</FieldLabel>
        <textarea rows={3} maxLength={500} value={adminNotes} onChange={(event) => setAdminNotes(event.target.value)} className={`${inputClass()} resize-none`} />
      </div>
    </ModalShell>
  );
}
