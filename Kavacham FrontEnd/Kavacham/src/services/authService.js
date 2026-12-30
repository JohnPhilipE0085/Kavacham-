
import axiosInstance from "../api/axiosInstance";


export const loginUser = async (credentials) => {
  
  const response = await axiosInstance.post(
    "/auth/login/",
    credentials
  );

  return response.data;
};

export const GoogleLoginAPI = async (credential) => {
  const response = await axiosInstance.post(
    "/auth/google-login/",
    { credential }
  );

  return response.data;
};

export const userSingUp = async () => {
  const response = await axiosInstance.get("/auth/singup/");
  return response.data;
};

export const logoutUser = async () => {
    const response = await axiosInstance.post("/auth/logout/");
    return response
    };

export const signupUser = async (signupData) => {
    const response = await axiosInstance.post(
        "/auth/signup/",
        signupData
    );

    return response.data;
};

export const requestSignupOtp = async (phoneNo) => {
    const response = await axiosInstance.post(
        "/auth/send-otp/",
        { phone_no: phoneNo }
    );

    return response.data;
};

export const verifySignupOtp = async ({ phone_no, otp }) => {
    const response = await axiosInstance.post(
        "/auth/verify-otp/",
        { phone_no, otp }
    );

    return response.data;
};

export const sendForgotPasswordOtp = async (email) => {
    const response = await axiosInstance.post(
        "/auth/forgot-password/send-otp/",
        { email }
    );

    return response.data;
};

export const verifyForgotPasswordOtp = async ({ email, otp }) => {
    const response = await axiosInstance.post(
        "/auth/forgot-password/verify-otp/",
        { email, otp }
    );

    return response.data;
};

export const resetPassword = async (resetData) => {
    const response = await axiosInstance.post(
        "/auth/forgot-password/reset/",
        resetData
    );

    return response.data;
};