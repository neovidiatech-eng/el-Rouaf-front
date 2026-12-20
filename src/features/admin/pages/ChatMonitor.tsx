import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Search } from "lucide-react";
import api from "../../../lib/axios";
import { useLanguage } from "../../../contexts/LanguageContext";
import { TableSkeleton } from "../../../components/ui/CustomSkeleton";

interface ConversationItem {
  id?: string;
  conversationId?: string;
  _id?: string;
  participants?: { id: string; name?: string; email?: string; role?: string }[];
  otherParty?: {
    teacher?: { id: string; name?: string; email?: string; image?: string | null };
    student?: { id: string; name?: string; email?: string; image?: string | null };
  };
  lastMessage?: string | { content?: string; text?: string; createdAt?: string };
  lastMessageAt?: string;
  updatedAt?: string;
}

export default function ChatMonitor() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const tx = (ar: string, en: string) => (isAr ? ar : en);

  const [search, setSearch] = useState("");
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-chat-conversations"],
    queryFn: async () => {
      const res = await api.get("/chat/conversations");
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.conversations ?? raw?.items ?? [];
    },
  });

  const { data: messagesData, isLoading: msgsLoading } = useQuery({
    queryKey: ["admin-chat-messages", selectedConvId],
    enabled: !!selectedConvId,
    queryFn: async () => {
      const res = await api.get(`/chat/conversations/${selectedConvId}/messages`);
      const raw = res.data?.data ?? res.data;
      return Array.isArray(raw) ? raw : raw?.messages ?? raw?.items ?? [];
    },
  });

  const conversations: ConversationItem[] = Array.isArray(data) ? data : [];
  const filtered = conversations.filter((conv) => {
    const names = [
      conv.otherParty?.student,
      conv.otherParty?.teacher,
      ...(Array.isArray(conv.participants) ? conv.participants : []),
    ]
      .map((participant) => participant?.name || participant?.email || "")
      .join(" ")
      .toLowerCase();
    return names.includes(search.toLowerCase());
  });
  const messagesList: any[] = Array.isArray(messagesData) ? messagesData : [];

  return (
    <div className="p-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{tx("مراقبة محادثات المنصة", "Platform Chat Monitor")}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {tx("قراءة محادثات المنصة عند وجود شكوى", "Inspect platform conversations when reviewing complaints")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tx("بحث باسم المشارك...", "Search participant...")}
              className="w-full ps-9 pe-4 py-2 border border-gray-200 rounded-xl text-sm"
            />
          </div>

          {isLoading ? (
            <TableSkeleton rows={5} columns={1} />
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">
              <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>{tx("لا توجد محادثات", "No conversations found")}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 max-h-[520px] overflow-y-auto">
              {filtered.map((conv, index) => {
                const conversationId = conv.id || conv.conversationId || conv._id;
                const participantsLabel = [
                  conv.otherParty?.student,
                  conv.otherParty?.teacher,
                  ...(Array.isArray(conv.participants) ? conv.participants : []),
                ]
                  .map((participant) => participant?.name || participant?.email)
                  .filter(Boolean)
                  .filter((name, nameIndex, names) => names.indexOf(name) === nameIndex)
                  .join(" · ") || (conversationId ? conversationId.slice(0, 8) : tx("محادثة بدون معرّف", "Conversation without ID"));
                const lastMessage = typeof conv.lastMessage === "string"
                  ? conv.lastMessage
                  : conv.lastMessage?.content || conv.lastMessage?.text || "—";
                return (
                  <button
                    key={conversationId || `${participantsLabel}-${index}`}
                    disabled={!conversationId}
                    onClick={() => conversationId && setSelectedConvId(conversationId)}
                    className={`w-full text-start p-3 rounded-xl transition-colors ${
                      selectedConvId === conversationId ? "bg-primary/10 text-primary" : "hover:bg-gray-50"
                    }`}
                  >
                    <p className="font-medium text-sm text-gray-900 truncate">{participantsLabel}</p>
                    <p className="text-xs text-gray-400 truncate mt-1">
                      {lastMessage}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 min-h-[420px] flex flex-col">
          {!selectedConvId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-sm">
              <MessageSquare className="w-12 h-12 mb-2 opacity-30" />
              <p>{tx("اختر محادثة لعرض الرسائل", "Select a conversation to view messages")}</p>
            </div>
          ) : msgsLoading ? (
            <TableSkeleton rows={6} columns={1} />
          ) : messagesList.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              {tx("لا توجد رسائل في هذه المحادثة", "No messages in this conversation")}
            </div>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto">
              {messagesList.map((msg: any, idx: number) => (
                <div key={msg.id || idx} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                    <span className="font-semibold text-gray-700">{msg.sender?.name || msg.senderName || "User"}</span>
                    <span>{msg.createdAt ? new Date(msg.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US") : ""}</span>
                  </div>
                  <p className="text-sm text-gray-800">{msg.content || msg.text || ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
