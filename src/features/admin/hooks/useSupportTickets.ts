import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignTicket,
  closeTicket,
  getTicket,
  getTicketStaff,
  getTickets,
  reopenTicket,
  sendTicketMessage,
  updateTicketStatus,
} from "../services/SupportTicketsServices";
import { TicketListParams, TicketStatus } from "../../../types/tickets";

export const ticketKeys = {
  all: ["supportTickets"] as const,
  list: (params: TicketListParams) => ["supportTickets", "list", params] as const,
  detail: (id: string) => ["supportTickets", "detail", id] as const,
  staff: ["supportTickets", "staff"] as const,
};

export const useTickets = (params: TicketListParams) =>
  useQuery({
    queryKey: ticketKeys.list(params),
    queryFn: () => getTickets(params),
    placeholderData: keepPreviousData,
  });

/** Total per status, for the summary cards (one `limit=1` request each). */
export const useTicketCount = (status?: TicketStatus, assignedStaffId?: string) =>
  useQuery({
    queryKey: ticketKeys.list({ status, assignedStaffId, limit: 1 }),
    queryFn: () => getTickets({ status, assignedStaffId, limit: 1 }),
    select: (data) => data.pagination?.totalItems ?? 0,
  });

export const useTicket = (ticketId: string | null) =>
  useQuery({
    queryKey: ticketKeys.detail(ticketId ?? ""),
    queryFn: () => getTicket(ticketId!),
    enabled: Boolean(ticketId),
    // Keep the conversation fresh while it is open.
    refetchInterval: 30_000,
  });

/** `enabled` is false in the moderator view, which never shows the staff list. */
export const useTicketStaff = (enabled = true) =>
  useQuery({
    queryKey: ticketKeys.staff,
    queryFn: getTicketStaff,
    staleTime: 5 * 60_000,
    enabled,
  });

const useTicketMutation = <TVariables>(mutationFn: (variables: TVariables) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  });
};

export const useSendTicketMessage = () => useTicketMutation(sendTicketMessage);
export const useUpdateTicketStatus = () => useTicketMutation(updateTicketStatus);
export const useAssignTicket = () => useTicketMutation(assignTicket);
export const useCloseTicket = () => useTicketMutation(closeTicket);
export const useReopenTicket = () => useTicketMutation(reopenTicket);
