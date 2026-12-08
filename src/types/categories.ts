import { Pagination } from './course';

export interface CategoriesResponse {
  message: string;
  status: number;
  lang: string;
  data: CategoriesData;
}

export interface CategoryResponse {
  message: string;
  status: number;
  lang: string;
  data: CategoryItem;
}

export interface CategoriesData {
  categories: CategoryItem[];
  pagination: Pagination;
}

export interface CategoryItem {
  id: string;
  slug: string;
  image: string | null;
  createdAt: string;
  updatedAt: string;
  translations: CategoryItemTranslation[];
  coursesCount: number;
}

export interface CategoryItemTranslation {
  id: string;
  locale: string;
  name: string;
  description: string;
}

export interface CategoryMutationInput {
  name: string;
  description: string;
  slug: string;
  locale: string;
}
