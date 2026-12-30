import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice"
import adminAuthReducer from "../features/admin/adminAuthSlice";
import adminManagementReducer from "../features/admin/adminManagementSlice";
import officerAuthReducer from "../features/officer/officerAuthSlice";


export const store = configureStore({
  reducer: {
    auth: authReducer,
    adminAuth: adminAuthReducer,
    adminManagement: adminManagementReducer,
    officerAuth: officerAuthReducer,
  },
});