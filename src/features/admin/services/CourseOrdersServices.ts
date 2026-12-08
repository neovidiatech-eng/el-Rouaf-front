import api from "../../../lib/axios";
import { CourseOrdersResponse, CourseOrderStatus } from "../../../types/course";

export interface CourseOrdersParams {
  status?: CourseOrderStatus;
  page?: number;
  limit?: number;
}

export const getCourseOrders = async (params: CourseOrdersParams = {}): Promise<CourseOrdersResponse> => {
  const response = await api.get<CourseOrdersResponse>("/course-orders", {
    params: Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== "")),
  });
  return response.data;
};

export const updateCourseOrderStatus = async ({
  id,
  status,
  adminNotes,
}: {
  id: string;
  status: "approved" | "rejected";
  adminNotes?: string | null;
}) => {
  const response = await api.put(`/course-orders/${id}/status`, { status, adminNotes: adminNotes || null });
  return response.data;
};
