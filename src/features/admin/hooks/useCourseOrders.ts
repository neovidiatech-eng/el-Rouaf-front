import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CourseOrdersParams, getCourseOrders, updateCourseOrderStatus } from "../services/CourseOrdersServices";

export const useCourseOrders = (params: CourseOrdersParams) =>
  useQuery({
    queryKey: ["courseOrders", params],
    queryFn: () => getCourseOrders(params),
    placeholderData: keepPreviousData,
  });

export const useUpdateCourseOrderStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateCourseOrderStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["courseOrders"] });
      // Approving an order enrolls the student, which changes course counters.
      queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });
};
