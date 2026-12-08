import api from "../../../lib/axios";
import { ApiEnvelope } from "../../../types/course";
import {
  StaffOption,
  SupportTicketDetails,
  TicketListParams,
  TicketListResponse,
  TicketStatus,
} from "../../../types/tickets";

const cleanParams = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ""));

// NOTE: the `sort` query param is not sent: every value returns 400 "Invalid database query" (see backend notes).
export const getTickets = async (params: TicketListParams = {}): Promise<TicketListResponse> => {
  const response = await api.get<ApiEnvelope<TicketListResponse>>("/tickets", { params: cleanParams(params) });
  return response.data.data;
};

/** The ticket detail embeds the whole conversation (`supportMessages`), so no separate /messages call is needed. */
export const getTicket = async (ticketId: string): Promise<SupportTicketDetails> => {
  const response = await api.get<ApiEnvelope<SupportTicketDetails>>(`/tickets/${ticketId}`);
  return response.data.data;
};

export const sendTicketMessage = async ({ ticketId, message }: { ticketId: string; message: string }) => {
  const response = await api.post(`/tickets/${ticketId}/send-message`, { message });
  return response.data;
};

export const updateTicketStatus = async ({ ticketId, status }: { ticketId: string; status: TicketStatus }) => {
  const response = await api.patch(`/tickets/${ticketId}/status`, { status });
  return response.data;
};

export const assignTicket = async ({ ticketId, moderatorUserId }: { ticketId: string; moderatorUserId: string | null }) => {
  const response = await api.patch(`/tickets/${ticketId}/assign`, { moderatorUserId });
  return response.data;
};

export const closeTicket = async (ticketId: string) => {
  const response = await api.post(`/tickets/${ticketId}/close`);
  return response.data;
};

export const reopenTicket = async ({ ticketId, message }: { ticketId: string; message?: string | null }) => {
  const response = await api.post(`/tickets/${ticketId}/reopen`, message ? { message } : {});
  return response.data;
};

/** Moderators a ticket can be assigned to. `moderatorUserId` is the moderator's user id, not the moderator record id. */
export const getTicketStaff = async (): Promise<StaffOption[]> => {
  const response = await api.get<ApiEnvelope<{ items: { user: { id: string; name: string; email: string } | null; status?: string }[] }>>(
    "/moderator",
    { params: { limit: 100 } },
  );
  return (response.data.data?.items ?? [])
    .filter((item) => item.user)
    .map((item) => ({ userId: item.user!.id, name: item.user!.name, email: item.user!.email }));
};
