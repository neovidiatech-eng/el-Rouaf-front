import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCategory, deleteCategory, getCategories, getCategoryById, updateCategory } from "../services/CategoriesServices";
import { CategoryMutationInput } from "../../../types/categories";

export const useCategories = (limit = "100", page = "1") => useQuery({
    queryKey: ["categories", { limit, page }],
    queryFn: () => getCategories(limit, page),
});

export const useCategory = (id: string) => useQuery({
    queryKey: ["categories", id],
    queryFn: () => getCategoryById(id),
    enabled: Boolean(id),
});

export const useCreateCategory = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CategoryMutationInput) => createCategory(data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
    });
};

export const useUpdateCategory = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: CategoryMutationInput }) => updateCategory(id, data),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
    });
};

export const useDeleteCategory = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => deleteCategory(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
    });
};
