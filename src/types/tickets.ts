import { Pagination } from "./course";

export const TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export interface TicketPerson {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role?: { name: string } | null;
}

export interface TicketAttachment {
  id: string;
  messageId: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: TicketPerson | null;
  attachments: TicketAttachment[];
}

export interface SupportTicket {
  id: string;
  ticketNumber: number;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  userId: string;
  assignedStaffId: string | null;
  lastMessageAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: TicketPerson | null;
  staff: TicketPerson | null;
}

/** GET /tickets/{id} also embeds the whole conversation. */
export interface SupportTicketDetails extends SupportTicket {
  supportMessages?: TicketMessage[];
}

export interface TicketListParams {
  page?: number;
  limit?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedStaffId?: string;
  search?: string;
}

/** GET /tickets → data: { data: [...], pagination } */
export interface TicketListResponse {
  data: SupportTicket[];
  pagination: Pagination;
}

export interface StaffOption {
  userId: string;
  name: string;
  email: string;
}
