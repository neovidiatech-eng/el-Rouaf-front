import api from "../../../lib/axios";
import {
    CategoriesResponse,
    CategoryItem,
    CategoryMutationInput,
    CategoryResponse,
} from "../../../types/categories";

export const getCategories = async (limit = "100", page = "1"): Promise<CategoriesResponse> => {
    const response = await api.get<CategoriesResponse>("/categories", { params: { limit, page } });
    return response.data;
};

export const getCategoryById = async (id: string): Promise<CategoryItem> => {
    const response = await api.get<CategoryResponse>(`/categories/${id}`);
    return response.data.data;
};

export const createCategory = async (data: CategoryMutationInput): Promise<CategoryResponse> => {
    const response = await api.post<CategoryResponse>("/categories", data, { params: { slug: data.slug } });
    return response.data;
};

export const updateCategory = async (id: string, data: CategoryMutationInput): Promise<CategoryResponse> => {
    const response = await api.patch<CategoryResponse>(`/categories/${id}`, data, { params: { slug: data.slug } });
    return response.data;
};

export const deleteCategory = async (id: string): Promise<void> => {
    await api.delete(`/categories/${id}`);
};
