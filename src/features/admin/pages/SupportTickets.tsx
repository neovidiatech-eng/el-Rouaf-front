import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { message } from "antd";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Lock,
  LifeBuoy,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import CustomSelect from "../../../components/ui/CustomSelect";
import Pagination from "../../../components/ui/Pagination";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";
import { useDebounce } from "../../../hooks/useDebounce";
import { useConfirm } from "../../../hooks/useConfirm";
import {
  SupportTicket,
  SupportTicketDetails,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketPriority,
  TicketStatus,
} from "../../../types/tickets";
import {
  useAssignTicket,
  useCloseTicket,
  useReopenTicket,
  useSendTicketMessage,
  useTicket,
  useTicketCount,
  useTicketStaff,
  useTickets,
  useUpdateTicketStatus,
} from "../hooks/useSupportTickets";
import { mediaUrl, useTx } from "./LMSCourses/courseUtils";
import { getCurrentUserId } from "../../../utils/auth";

/**
 * "all": admin view, every ticket, can filter by and change the assignee.
 * "assigned": moderator view, only tickets assigned to the signed-in user, no assignee filter or reassignment.
 * The "assigned" restriction is a UI one: the API itself still lets moderators read and assign every ticket
 * (see docs/backend-notes-tickets.md).
 */
export type TicketScope = "all" | "assigned";

const ScopeContext = createContext<{ assignedOnly: boolean; myUserId: string | null }>({ assignedOnly: false, myUserId: null });
const useScope = () => useContext(ScopeContext);

type Labels<T extends string> = Record<T, { ar: string; en: string }>;

const STATUS_LABELS: Labels<TicketStatus> = {
  open: { ar: "مفتوحة", en: "Open" },
  in_progress: { ar: "قيد المعالجة", en: "In progress" },
  resolved: { ar: "تم الحل", en: "Resolved" },
  closed: { ar: "مغلقة", en: "Closed" },
};

const STATUS_STYLES: Record<TicketStatus, string> = {
  open: "bg-blue-50 text-blue-700 ring-blue-200",
  in_progress: "bg-amber-50 text-amber-700 ring-amber-200",
  resolved: "bg-green-50 text-green-700 ring-green-200",
  closed: "bg-gray-100 text-gray-600 ring-gray-200",
};

const PRIORITY_LABELS: Labels<TicketPriority> = {
  low: { ar: "منخفضة", en: "Low" },
  medium: { ar: "متوسطة", en: "Medium" },
  high: { ar: "عالية", en: "High" },
  urgent: { ar: "عاجلة", en: "Urgent" },
};

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  low: "text-gray-500",
  medium: "text-blue-600",
  high: "text-orange-600",
  urgent: "text-red-600",
};

const PRIORITY_DOTS: Record<TicketPriority, string> = {
  low: "bg-gray-400",
  medium: "bg-blue-500",
  high: "bg-orange-500",
  urgent: "bg-red-500 animate-pulse",
};

const PAGE_SIZE = 10;

const initials = (name?: string | null) =>
  (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const useDates = () => {
  const { language } = useTx();
  const locale = language === "ar" ? "ar-EG" : "en-US";
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  return {
    full: (value?: string | null) => (value ? new Date(value).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) : "—"),
    time: (value: string) => new Date(value).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }),
    day: (value: string) => new Date(value).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    ago: (value?: string | null) => {
      if (!value) return "—";
      const minutes = Math.round((new Date(value).getTime() - Date.now()) / 60_000);
      if (Math.abs(minutes) < 60) return relative.format(minutes, "minute");
      const hours = Math.round(minutes / 60);
      if (Math.abs(hours) < 24) return relative.format(hours, "hour");
      return relative.format(Math.round(hours / 24), "day");
    },
  };
};

export default function SupportTickets({ scope = "all" }: { scope?: TicketScope }) {
  const { tx } = useTx();
  const [searchParams, setSearchParams] = useSearchParams();
  const ticketId = searchParams.get("ticket");
  const scopeValue = useMemo(() => ({ assignedOnly: scope === "assigned", myUserId: getCurrentUserId() }), [scope]);

  const openTicket = (id: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set("ticket", id);
    else next.delete("ticket");
    setSearchParams(next);
  };

  // Without the user's id an "assigned" view would silently show every ticket, so refuse instead.
  if (scopeValue.assignedOnly && !scopeValue.myUserId) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {tx("تعذر التعرف على حسابك. سجّل الخروج ثم ادخل مرة أخرى.", "Could not identify your account. Please sign out and sign in again.")}
      </div>
    );
  }

  return (
    <ScopeContext.Provider value={scopeValue}>
      {ticketId ? <TicketDetails ticketId={ticketId} onBack={() => openTicket(null)} /> : <TicketsList onOpen={openTicket} />}
    </ScopeContext.Provider>
  );
}

// ---------------------------------------------------------------- List

function StatusBadge({ status }: { status: TicketStatus }) {
  const { tx } = useTx();
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}>
      {tx(STATUS_LABELS[status].ar, STATUS_LABELS[status].en)}
    </span>
  );
}

function PriorityLabel({ priority }: { priority: TicketPriority }) {
  const { tx } = useTx();
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}>
      <span className={`h-2 w-2 rounded-full ${PRIORITY_DOTS[priority]}`} />
      {tx(PRIORITY_LABELS[priority].ar, PRIORITY_LABELS[priority].en)}
    </span>
  );
}

function Avatar({ name, tone = "gray", size = "md" }: { name?: string | null; tone?: "gray" | "primary"; size?: "sm" | "md" }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-xs"} ${
        tone === "primary" ? "bg-primary text-white" : "bg-gray-100 text-gray-600"
      }`}
    >
      {initials(name)}
    </span>
  );
}

function StatCard({
  label,
  count,
  icon: Icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  count?: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-2xl border bg-white p-4 text-start shadow-sm transition-all hover:shadow-md ${
        active ? "border-primary ring-2 ring-primary/20" : "border-gray-100"
      }`}
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className="block text-xs text-gray-500">{label}</span>
        <span className="block text-2xl font-bold text-gray-900">{count ?? "…"}</span>
      </span>
    </button>
  );
}

function TicketsList({ onOpen }: { onOpen: (id: string) => void }) {
  const { tx, isAr } = useTx();
  const dates = useDates();
  const { assignedOnly, myUserId } = useScope();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [status, setStatus] = useState<TicketStatus>();
  const [priority, setPriority] = useState<TicketPriority>();
  const [assigneeFilter, setAssigneeFilter] = useState<string>();
  const [page, setPage] = useState(1);
  // Moderators are pinned to their own tickets; admins choose freely.
  const assignedStaffId = assignedOnly ? (myUserId ?? undefined) : assigneeFilter;

  useEffect(() => setPage(1), [debouncedSearch, status, priority, assignedStaffId]);

  const { data, isLoading, isFetching, isError } = useTickets({
    page,
    limit: PAGE_SIZE,
    status,
    priority,
    assignedStaffId,
    search: debouncedSearch.trim() || undefined,
  });
  const { data: staff = [] } = useTicketStaff(!assignedOnly);
  const assign = useAssignTicket();
  const staffOptions = useMemo(
    () =>
      staff.map((member) => ({
        value: member.userId,
        label: member.name || member.email,
      })),
    [staff],
  );

  const scopedTo = assignedOnly ? assignedStaffId : undefined;
  const counts = {
    all: useTicketCount(undefined, scopedTo).data,
    open: useTicketCount("open", scopedTo).data,
    in_progress: useTicketCount("in_progress", scopedTo).data,
    resolved: useTicketCount("resolved", scopedTo).data,
    closed: useTicketCount("closed", scopedTo).data,
  };

  const tickets = data?.data ?? [];
  const pagination = data?.pagination;

  const stats: { key: TicketStatus | undefined; label: string; icon: typeof Inbox; tone: string }[] = [
    {
      key: undefined,
      label: assignedOnly ? tx("كل تذاكري", "All my tickets") : tx("كل التذاكر", "All tickets"),
      icon: LifeBuoy,
      tone: "bg-primary/10 text-primary",
    },
    { key: "open", label: tx("مفتوحة", "Open"), icon: Inbox, tone: "bg-blue-50 text-blue-600" },
    { key: "in_progress", label: tx("قيد المعالجة", "In progress"), icon: Clock, tone: "bg-amber-50 text-amber-600" },
    { key: "resolved", label: tx("تم الحل", "Resolved"), icon: CheckCircle2, tone: "bg-green-50 text-green-600" },
    { key: "closed", label: tx("مغلقة", "Closed"), icon: Lock, tone: "bg-gray-100 text-gray-600" },
  ];

  return (
    <div className="space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{tx("تذاكر الدعم", "Support tickets")}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {assignedOnly
            ? tx("التذاكر المسندة إليك من الإدارة", "Tickets assigned to you by the admins")
            : tx("متابعة طلبات الدعم من الطلاب والمعلمين وأولياء الأمور والرد عليها", "Track and answer support requests from students, teachers and parents")}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => (
          <StatCard
            key={stat.key ?? "all"}
            label={stat.label}
            icon={stat.icon}
            tone={stat.tone}
            count={counts[stat.key ?? "all"]}
            active={status === stat.key}
            onClick={() => setStatus(stat.key)}
          />
        ))}
      </div>

      <div className={`grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm ${assignedOnly ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
        <div className="relative md:col-span-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={tx("ابحث بالموضوع...", "Search by subject...")}
            className="w-full rounded-lg border border-gray-200 py-2.5 pe-4 ps-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <CustomSelect
          allowClear
          value={status}
          onChange={setStatus}
          placeholder={tx("كل الحالات", "All statuses")}
          options={TICKET_STATUSES.map((value) => ({ value, label: tx(STATUS_LABELS[value].ar, STATUS_LABELS[value].en) }))}
        />
        <CustomSelect
          allowClear
          value={priority}
          onChange={setPriority}
          placeholder={tx("كل الأولويات", "All priorities")}
          options={TICKET_PRIORITIES.map((value) => ({ value, label: tx(PRIORITY_LABELS[value].ar, PRIORITY_LABELS[value].en) }))}
        />
        {!assignedOnly && (
          <CustomSelect
            allowClear
            value={assigneeFilter}
            onChange={setAssigneeFilter}
            placeholder={tx("كل المسؤولين", "All assignees")}
            options={staff.map((member) => ({ value: member.userId, label: member.name }))}
          />
        )}
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{tx("تعذر تحميل التذاكر", "Could not load tickets")}</div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white py-16 text-center text-gray-400">
          <LifeBuoy className="mx-auto mb-3 h-14 w-14 opacity-30" />
          <p>{tx("لا توجد تذاكر", "No tickets")}</p>
        </div>
      ) : (
        <div className={`overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm transition-opacity ${isFetching ? "opacity-70" : ""}`}>
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs font-semibold text-gray-600">
              <tr>
                <th className="px-3 py-3 text-start">#</th>
                <th className="px-3 py-3 text-start">{tx("الموضوع", "Subject")}</th>
                <th className="px-3 py-3 text-start">{tx("مقدم الطلب", "Requester")}</th>
                <th className="px-3 py-3 text-start">{tx("الأولوية", "Priority")}</th>
                <th className="px-3 py-3 text-start">{tx("الحالة", "Status")}</th>
                {!assignedOnly && <th className="px-3 py-3 text-start">{tx("المسؤول", "Assignee")}</th>}
                <th className="px-3 py-3 text-start">{tx("آخر نشاط", "Last activity")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tickets.map((ticket) => (
                <TicketRow
                  key={ticket.id}
                  ticket={ticket}
                  onOpen={onOpen}
                  ago={dates.ago}
                  full={dates.full}
                  staffOptions={staffOptions}
                  isAssigning={assign.isPending}
                  onAssign={(moderatorUserId) =>
                    assign.mutate(
                      { ticketId: ticket.id, moderatorUserId },
                      {
                        onSuccess: () =>
                          message.success(
                            moderatorUserId ? tx("تم إسناد التذكرة", "Ticket assigned") : tx("تم إلغاء الإسناد", "Ticket unassigned"),
                          ),
                      },
                    )
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          itemsPerPage={pagination.limit}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

function TicketRow({
  ticket,
  onOpen,
  ago,
  full,
  staffOptions,
  isAssigning,
  onAssign,
}: {
  ticket: SupportTicket;
  onOpen: (id: string) => void;
  ago: (value?: string | null) => string;
  full: (value?: string | null) => string;
  staffOptions: { value: string; label: string }[];
  isAssigning: boolean;
  onAssign: (moderatorUserId: string | null) => void;
}) {
  const { tx } = useTx();
  const { assignedOnly } = useScope();
  return (
    <tr onClick={() => onOpen(ticket.id)} className="cursor-pointer transition-colors hover:bg-gray-50">
      <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-gray-400">#{ticket.ticketNumber}</td>
      <td className="max-w-[200px] px-3 py-3">
        <p className="truncate font-medium text-gray-900">{ticket.subject}</p>
      </td>
      <td className="max-w-[180px] px-3 py-3">
        <div className="flex items-center gap-2">
          <Avatar name={ticket.user?.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-gray-800">{ticket.user?.name ?? "—"}</p>
            <p className="truncate text-xs text-gray-400">{ticket.user?.email}</p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-3">
        <PriorityLabel priority={ticket.priority} />
      </td>
      <td className="whitespace-nowrap px-3 py-3">
        <StatusBadge status={ticket.status} />
      </td>
      {!assignedOnly && (
        <td className="whitespace-nowrap px-3 py-3 text-gray-600" onClick={(e) => e.stopPropagation()}>
          <div className="w-36">
            <CustomSelect
              allowClear
              value={ticket.assignedStaffId ?? undefined}
              disabled={isAssigning}
              placeholder={tx("غير مُسندة", "Unassigned")}
              onChange={(val?: string) => onAssign(val ?? null)}
              options={staffOptions}
            />
          </div>
        </td>
      )}
      <td className="whitespace-nowrap px-3 py-3 text-xs text-gray-500" title={full(ticket.lastMessageAt ?? ticket.updatedAt)}>
        {ago(ticket.lastMessageAt ?? ticket.updatedAt)}
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------- Details

function TicketDetails({ ticketId, onBack }: { ticketId: string; onBack: () => void }) {
  const { tx, isAr } = useTx();
  const { assignedOnly, myUserId } = useScope();
  const { data: ticket, isLoading, isError } = useTicket(ticketId);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-5" dir={isAr ? "rtl" : "ltr"}>
      <button
        onClick={onBack}
        className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm hover:text-gray-900"
      >
        <BackIcon className="h-4 w-4" />
        {tx("رجوع للتذاكر", "Back to tickets")}
      </button>

      {isLoading ? (
        <TableSkeleton />
      ) : isError || !ticket ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{tx("تعذر تحميل التذكرة", "Could not load the ticket")}</div>
      ) : assignedOnly && ticket.assignedStaffId !== myUserId ? (
        // Opened through a link: the API would return it, but it isn't this moderator's ticket.
        <div className="rounded-2xl border border-gray-100 bg-white py-16 text-center text-gray-500">
          <Lock className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          {tx("هذه التذكرة غير مسندة إليك.", "This ticket is not assigned to you.")}
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm text-gray-400">#{ticket.ticketNumber}</span>
              <StatusBadge status={ticket.status} />
              <PriorityLabel priority={ticket.priority} />
            </div>
            <h1 className="mt-2 text-xl font-bold text-gray-900">{ticket.subject}</h1>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Conversation ticket={ticket} />
            <TicketSidebar ticket={ticket} />
          </div>
        </>
      )}
    </div>
  );
}

function Conversation({ ticket }: { ticket: SupportTicketDetails }) {
  const { tx } = useTx();
  const dates = useDates();
  const sendMessage = useSendTicketMessage();
  const [reply, setReply] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const messages = useMemo(
    () => [...(ticket.supportMessages ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [ticket.supportMessages],
  );
  const isClosed = ticket.status === "closed";

  // Block body on purpose: newer browsers make scrollIntoView return a Promise,
  // and React would treat an implicitly returned value as the effect's cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = () => {
    const text = reply.trim();
    if (!text || sendMessage.isPending) return;
    sendMessage.mutate({ ticketId: ticket.id, message: text }, { onSuccess: () => setReply("") });
  };

  let lastDay = "";

  return (
    <section className="flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:col-span-2">
      <header className="border-b border-gray-100 px-5 py-3 text-sm font-semibold text-gray-700">
        {tx("المحادثة", "Conversation")} <span className="text-xs font-normal text-gray-400">({messages.length})</span>
      </header>

      <div className="max-h-[60vh] flex-1 space-y-4 overflow-y-auto bg-gray-50/60 px-5 py-4">
        {messages.length === 0 && <p className="py-10 text-center text-sm text-gray-400">{tx("لا توجد رسائل", "No messages")}</p>}
        {messages.map((msg) => {
          // Anything not written by the requester comes from the support team.
          const fromSupport = msg.senderId !== ticket.userId;
          const day = dates.day(msg.createdAt);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={msg.id}>
              {showDay && (
                <div className="my-3 flex items-center gap-3 text-[11px] text-gray-400">
                  <span className="h-px flex-1 bg-gray-200" />
                  {day}
                  <span className="h-px flex-1 bg-gray-200" />
                </div>
              )}
              <div className={`flex items-end gap-2 ${fromSupport ? "flex-row-reverse" : ""}`}>
                <Avatar name={msg.sender?.name} tone={fromSupport ? "primary" : "gray"} size="sm" />
                <div className={`max-w-[78%] ${fromSupport ? "items-end text-end" : ""} flex flex-col`}>
                  <span className="mb-1 px-1 text-[11px] text-gray-400">
                    {msg.sender?.name ?? "—"}
                    {fromSupport && ` · ${tx("الدعم", "Support")}`}
                  </span>
                  <div
                    className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-start text-sm leading-relaxed ${
                      fromSupport ? "rounded-ee-sm bg-primary text-white" : "rounded-es-sm border border-gray-100 bg-white text-gray-800"
                    }`}
                  >
                    {msg.body}
                    {msg.attachments?.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {msg.attachments.map((file) => (
                          <a
                            key={file.id}
                            href={mediaUrl(file.url) ?? "#"}
                            target="_blank"
                            rel="noreferrer"
                            className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs underline-offset-2 hover:underline ${
                              fromSupport ? "bg-white/15 text-white" : "bg-gray-50 text-blue-600"
                            }`}
                          >
                            <Paperclip className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{file.fileName}</span>
                            <span className="shrink-0 opacity-70">({Math.max(1, Math.round(file.size / 1024))} KB)</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[10px] text-gray-400">{dates.time(msg.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <footer className="border-t border-gray-100 p-3">
        {isClosed ? (
          <p className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500">
            <Lock className="h-4 w-4" />
            {tx("التذكرة مغلقة. أعد فتحها من القائمة الجانبية للرد.", "This ticket is closed. Reopen it from the side panel to reply.")}
          </p>
        ) : (
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder={tx("اكتب ردك... (Ctrl + Enter للإرسال)", "Write a reply... (Ctrl + Enter to send)")}
              className="max-h-40 min-h-[44px] flex-1 resize-y rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="button"
              onClick={send}
              disabled={!reply.trim() || sendMessage.isPending}
              className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white shadow-sm hover:opacity-90 disabled:opacity-50"
            >
              {sendMessage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}
              {tx("إرسال", "Send")}
            </button>
          </div>
        )}
      </footer>
    </section>
  );
}

function TicketSidebar({ ticket }: { ticket: SupportTicketDetails }) {
  const { tx } = useTx();
  const dates = useDates();
  const { confirm, ConfirmDialog } = useConfirm();
  const { assignedOnly } = useScope();
  const { data: staff = [] } = useTicketStaff(!assignedOnly);
  const updateStatus = useUpdateTicketStatus();
  const assign = useAssignTicket();
  const close = useCloseTicket();
  const reopen = useReopenTicket();

  const isClosed = ticket.status === "closed";

  // Keep the current assignee selectable even when they are not a moderator (e.g. an admin).
  const staffOptions = useMemo(() => {
    const options = staff.map((member) => ({ value: member.userId, label: member.name }));
    if (ticket.staff && !options.some((option) => option.value === ticket.staff!.id)) {
      options.unshift({ value: ticket.staff.id, label: ticket.staff.name });
    }
    return options;
  }, [staff, ticket.staff]);

  const done = (text: string) => () => message.success(text);

  const handleClose = async () => {
    const confirmed = await confirm({
      title: tx("إغلاق التذكرة", "Close ticket"),
      message: tx("لن يتمكن المستخدم من الرد بعد الإغلاق إلا إذا أُعيد فتح التذكرة.", "The user cannot reply after closing unless the ticket is reopened."),
      confirmText: tx("إغلاق", "Close"),
      cancelText: tx("إلغاء", "Cancel"),
    });
    if (confirmed) close.mutate(ticket.id, { onSuccess: done(tx("تم إغلاق التذكرة", "Ticket closed")) });
  };

  return (
    <aside className="space-y-4">
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">{tx("مقدم الطلب", "Requester")}</h2>
        <div className="flex items-center gap-3">
          <Avatar name={ticket.user?.name} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-gray-900">{ticket.user?.name ?? "—"}</p>
            {ticket.user?.role?.name && <p className="text-xs capitalize text-gray-500">{ticket.user.role.name}</p>}
          </div>
        </div>
        <dl className="mt-3 space-y-1.5 text-sm">
          {ticket.user?.email && (
            <a href={`mailto:${ticket.user.email}`} className="block truncate text-blue-600 hover:underline">
              {ticket.user.email}
            </a>
          )}
          {ticket.user?.phone && (
            <a href={`tel:${ticket.user.phone}`} className="block text-gray-600 hover:underline">
              <bdi dir="ltr">{ticket.user.phone}</bdi>
            </a>
          )}
        </dl>
      </div>

      <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400">{tx("إدارة التذكرة", "Manage ticket")}</h2>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">{tx("الحالة", "Status")}</label>
          <CustomSelect
            value={ticket.status}
            disabled={updateStatus.isPending}
            onChange={(status: TicketStatus) =>
              updateStatus.mutate({ ticketId: ticket.id, status }, { onSuccess: done(tx("تم تحديث الحالة", "Status updated")) })
            }
            options={TICKET_STATUSES.map((value) => ({ value, label: tx(STATUS_LABELS[value].ar, STATUS_LABELS[value].en) }))}
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-gray-700">
            <UserRound className="h-3.5 w-3.5 text-gray-400" /> {tx("المسؤول", "Assignee")}
          </label>
          {assignedOnly ? (
            // Moderators can't reassign: only an admin decides who owns a ticket.
            <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-sm text-gray-700">
              {ticket.staff?.name ?? "—"} <span className="text-xs text-gray-400">({tx("أنت", "you")})</span>
            </p>
          ) : (
            <CustomSelect
              allowClear
              value={ticket.assignedStaffId ?? undefined}
              disabled={assign.isPending}
              placeholder={tx("غير مُسندة", "Unassigned")}
              onChange={(moderatorUserId?: string) =>
                assign.mutate(
                  { ticketId: ticket.id, moderatorUserId: moderatorUserId ?? null },
                  { onSuccess: done(moderatorUserId ? tx("تم إسناد التذكرة", "Ticket assigned") : tx("تم إلغاء الإسناد", "Ticket unassigned")) },
                )
              }
              options={staffOptions}
            />
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-gray-100 pt-4">
          {ticket.status !== "resolved" && !isClosed && (
            <button
              type="button"
              disabled={updateStatus.isPending}
              onClick={() => updateStatus.mutate({ ticketId: ticket.id, status: "resolved" }, { onSuccess: done(tx("تم تعليم التذكرة كمحلولة", "Marked as resolved")) })}
              className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> {tx("تعليم كمحلولة", "Mark as resolved")}
            </button>
          )}
          {isClosed ? (
            <button
              type="button"
              disabled={reopen.isPending}
              onClick={() => reopen.mutate({ ticketId: ticket.id }, { onSuccess: done(tx("تم إعادة فتح التذكرة", "Ticket reopened")) })}
              className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {reopen.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} {tx("إعادة فتح", "Reopen")}
            </button>
          ) : (
            <button
              type="button"
              disabled={close.isPending}
              onClick={handleClose}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {close.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} {tx("إغلاق التذكرة", "Close ticket")}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">{tx("التواريخ", "Timeline")}</h2>
        <dl className="space-y-2 text-sm">
          {[
            [tx("تاريخ الإنشاء", "Created"), ticket.createdAt],
            [tx("آخر رسالة", "Last message"), ticket.lastMessageAt],
            [tx("تاريخ الحل", "Resolved"), ticket.resolvedAt],
            [tx("تاريخ الإغلاق", "Closed"), ticket.closedAt],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-gray-500">{label}</dt>
              <dd className="text-end text-gray-800">{dates.full(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {ConfirmDialog}
    </aside>
  );
}
