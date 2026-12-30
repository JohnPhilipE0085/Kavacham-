
import axiosInstance from "../api/axiosInstance";



export const getCurrentUser = async () => {
  const response = await axiosInstance.get("/auth/me/");

  return response.data;
};

export const getUserProfile = async () => {
  const response = await axiosInstance.get("/profile/");

  return response.data;
};

export const logoutUser = async () => {
  const response = await axiosInstance.post("/auth/logout/");

  return response.data;
};