import axiosInstance from "../api/axiosInstance";

export async function officerCsrfRequest() {
    await axiosInstance.get("/officer/auth/csrf/");
}

export async function officerLoginRequest(credentials) {
    await officerCsrfRequest();
    const response = await axiosInstance.post(
        "/officer/auth/login/",
        credentials
    );
    return response.data;
}

export async function officerSessionRequest() {
    const response = await axiosInstance.get("/officer/auth/session/");
    return response.data;
}

export async function officerLogoutRequest() {
    await officerCsrfRequest();
    const response = await axiosInstance.post("/officer/auth/logout/");
    return response.data;
}
