import axiosInstance from "../api/axiosInstance";

export const adminLoginRequest = async (credentials) => {
    const response = await axiosInstance.post(
        "/admin/auth/login/",
        credentials
    );

    return response.data;
};

export const getAdminSessionRequest = async () => {
    const response = await axiosInstance.get("/admin/auth/session/");
    return response.data;
};

export const getAdminProfileRequest = async () => {
    const response = await axiosInstance.get("/admin/profile/");
    return response.data;
};

export const adminLogoutRequest = async () => {
    await axiosInstance.get("/admin/auth/csrf/");
    const response = await axiosInstance.post("/admin/auth/logout/");
    return response.data;
};
