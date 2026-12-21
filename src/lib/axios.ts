import axios from "axios";
import { baseURL } from "../consts";
import i18n from "../../i18n";
import { message, Modal } from "antd";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Skip the global error toast; the caller handles the error itself. */
    skipErrorToast?: boolean;
    /** Mark requests that must not trigger another token refresh. */
    skipAuthRefresh?: boolean;
    /** Prevent retrying the same request more than once. */
    _authRetried?: boolean;
  }
}

const api = axios.create({
  baseURL: baseURL,
  timeout: 300000,
  withCredentials: true,
  headers: {

  }
});

let refreshPromise: Promise<string> | null = null;

const getStoredToken = () => localStorage.getItem("token") || sessionStorage.getItem("token");

const storeRefreshedToken = (token: string) => {
  if (localStorage.getItem("token")) {
    localStorage.setItem("token", token);
  } else {
    sessionStorage.setItem("token", token);
  }
};

const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = api
      .post(
        "/auth/refresh",
        null,
        { withCredentials: true, skipErrorToast: true, skipAuthRefresh: true },
      )
      .then((response) => {
        const body = response.data?.data ?? response.data;
        const token = body?.accessToken ?? body?.access_token ?? body?.token;
        if (typeof token !== "string" || !token) {
          throw new Error("Refresh response did not contain an access token");
        }
        storeRefreshedToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();

    config.headers ??= {};
    config.headers["Accept-Language"] = i18n.language;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const originalRequest = error.config;

    if (error.config?.skipErrorToast) {
      return Promise.reject(error);
    }

    if (status === 401 && originalRequest && !originalRequest._authRetried && !originalRequest.skipAuthRefresh) {
      const requestPath = String(originalRequest.url ?? "");
      if (!requestPath.startsWith("/auth/")) {
        originalRequest._authRetried = true;
        try {
          const token = await refreshAccessToken();
          originalRequest.headers ??= {};
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem("token");
          sessionStorage.removeItem("token");
          localStorage.removeItem("role");
          sessionStorage.removeItem("role");
          localStorage.removeItem("permissions");
          sessionStorage.removeItem("permissions");

          const publicPages = ["/login", "/register"];
          if (!publicPages.includes(window.location.pathname)) {
            window.location.href = "/login";
            message.error(i18n.t("sessionExpiredError") || "Session expired. Please login again.");
          }
          return Promise.reject(error);
        }
      }
    }

    let errorMessage = "An unknown error occurred. Please try again.";

    if (data) {
      if (typeof data === 'string') {
        if (data.trim().toLowerCase().startsWith('<!doctype html>') || data.toLowerCase().includes('<html')) {
          errorMessage = status === 404 ? "The requested resource was not found." : "A server error occurred.";
        } else {
          errorMessage = data;
        }
      } else if (data.error) {
        errorMessage = data.error;
      } else if (data.message) {
        errorMessage = data.message;
        if (data.errors && Array.isArray(data.errors)) {
          errorMessage = `${data.message}: ${data.errors.join(' | ')}`;
        }
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    const isPendingSubscription = errorMessage === "You already have a pending subscription request, please wait for the admin to approve it";

    if (isPendingSubscription) {
      Modal.warning({
        title: i18n.language === "ar" ? "طلب الاشتراك قيد الانتظار" : "Subscription Request Pending",
        content: i18n.language === "ar" 
          ? "لديك بالفعل طلب اشتراك قيد الانتظار، يرجى الانتظار حتى يوافق المسؤول عليه." 
          : "You already have a pending subscription request, please wait for the admin to approve it.",
        okText: i18n.language === "ar" ? "حسناً" : "OK",
        centered: true,
        maskClosable: false,
        keyboard: false,
      });
    } else {
      if (status === 401) {
        const token = getStoredToken();

        if (token) {
          // If token exists but we get 401, treat it as a role/permission issue
          message.error(i18n.t("unauthorizedRoleError") || errorMessage);
        } else {
          // Handle truly unauthorized (no token) - clear storage and redirect
          localStorage.removeItem("token");
          sessionStorage.removeItem("token");

          const publicPages = ["/login", "/register"];
          if (!publicPages.includes(window.location.pathname)) {
            window.location.href = "/login";
            message.error(i18n.t("sessionExpiredError") || errorMessage);
          }
        }
      } else if (status === 403) {
        message.error(errorMessage || "You do not have permission to perform this action.");
      } else if (status === 404) {
        message.error(errorMessage || "The requested resource was not found.");
      } else if (status >= 500) {
        message.error(errorMessage || "A server error occurred. Please try again later.");
      } else if (status) {
        message.error(errorMessage);
      } else {
        // Network error or other issues
        console.error("API Error:", error);
        message.error(errorMessage);
      }
    }

    return Promise.reject(error);
  },
);

export default api;

