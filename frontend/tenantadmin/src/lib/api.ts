import axios from "axios";

// Access Vite env var or default to local backend
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1"

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config: any) => {
        // 1. Inject Token
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // 2. Inject Tenant Slug from URL
        // Assumption: URL Structure is /:slug/...
        // We use window.location because react-router params aren't available outside components
        const pathSegments = window.location.pathname.split("/");
        // pathSegments[0] is empty string (leading slash)
        // pathSegments[1] is the slug (e.g., 'north-hospital')
        const slug = pathSegments[1];

        if (slug && slug !== 'login' && slug !== 'admin' && slug !== '') {
            console.log("Extracted Slug:", slug)
            config.headers['X-Tenant-Slug'] = slug;
        }

        return config;
    },
    (error: any) => Promise.reject(error)
);

api.interceptors.response.use(
    (response: any) => response,
    (error: any) => {
        if (error.response) {
            if (error.response.status === 401) {
                // Token invalid or expired
                const pathSegments = window.location.pathname.split("/");
                const slug = pathSegments[1];
                localStorage.removeItem("token");
                // Redirect to login (preserving slug if possible)
                if (slug && slug !== 'login') {
                    window.location.href = `/${slug}/login`;
                } else {
                    window.location.href = "/login"; // Fallback
                }
            } else if (error.response.status === 403) {
                // Permission denied
                console.error("Access forbidden:", error.response.data.detail);
            }
        }
        return Promise.reject(error);
    }
);

export default api;
