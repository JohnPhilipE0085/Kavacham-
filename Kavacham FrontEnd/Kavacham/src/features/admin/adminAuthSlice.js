import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    adminLoginRequest,
    adminLogoutRequest,
    getAdminSessionRequest,
} from "../../services/adminAuthService";

function getErrorMessage(error) {
    const status = error.response?.status;
    const data = error.response?.data;
    const responseMessage =
        typeof data === "string"
            ? data
            : data?.message || data?.detail ||
              (data && typeof data === "object"
                  ? Object.values(data)
                      .flat(Infinity)
                      .find((value) => typeof value === "string")
                  : null);

    if (status === 400) {
        return responseMessage || "Please enter a valid username and password.";
    }

    if (status === 401) {
        return responseMessage || "Invalid username or password.";
    }

    if (status === 403) {
        return responseMessage || "This account is not authorized for admin access.";
    }

    if (!error.response) {
        return error.code === "ECONNABORTED"
            ? "The request timed out. Please try again."
            : "Unable to connect to the admin server. Check your connection and try again.";
    }

    return responseMessage || "Admin sign-in failed. Please try again.";
}

function getLogoutErrorMessage(error) {
    if (error.response?.status === 403) {
        return "Logout was blocked by security validation. Please refresh and try again.";
    }

    if (error.response?.status >= 500) {
        return "The server could not complete logout. Please try again.";
    }

    if (!error.response) {
        return "Unable to reach the admin server. Check your connection and try again.";
    }

    return "Unable to complete admin logout. Please try again.";
}

export const adminLogin = createAsyncThunk(
    "adminAuth/login",
    async (credentials, { rejectWithValue }) => {
        try {
            const data = await adminLoginRequest(credentials);
            if (!data?.user) {
                return rejectWithValue("The admin login response did not include user details.");
            }

            return data.user;
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    },
    {
        condition: (_, { getState }) => getState().adminAuth.status !== "loading",
    }
);

export const adminLogout = createAsyncThunk(
    "adminAuth/logout",
    async (_, { rejectWithValue }) => {
        try {
            await adminLogoutRequest();
            return true;
        } catch (error) {
            return rejectWithValue(getLogoutErrorMessage(error));
        }
    },
    {
        condition: (_, { getState }) =>
            getState().adminAuth.logoutStatus !== "loading",
    }
);

export const checkAdminSession = createAsyncThunk(
    "adminAuth/checkSession",
    async (_, { rejectWithValue }) => {
        try {
            const data = await getAdminSessionRequest();
            if (!data?.user) {
                return rejectWithValue({
                    message: "The admin session response did not include user details.",
                });
            }

            return data.user;
        } catch (error) {
            if ([401, 403].includes(error.response?.status)) {
                return rejectWithValue({ unauthorized: true });
            }

            return rejectWithValue({
                message: error.response
                    ? "Unable to verify your admin session. Please try again."
                    : "Unable to connect to the admin server. Check your connection and try again.",
            });
        }
    },
    {
        condition: (_, { getState }) =>
            getState().adminAuth.sessionStatus !== "checking",
    }
);

const adminAuthSlice = createSlice({
    name: "adminAuth",
    initialState: {
        admin: null,
        isAuthenticated: false,
        status: "idle",
        error: null,
        sessionStatus: "idle",
        sessionError: null,
        logoutStatus: "idle",
    },
    reducers: {
        clearAdminAuthError: (state) => {
            state.error = null;
            state.sessionError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(adminLogin.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(adminLogin.fulfilled, (state, action) => {
                state.admin = action.payload;
                state.isAuthenticated = true;
                state.status = "succeeded";
                state.error = null;
                state.sessionStatus = "authenticated";
                state.sessionError = null;
            })
            .addCase(adminLogin.rejected, (state, action) => {
                state.admin = null;
                state.isAuthenticated = false;
                state.status = "failed";
                state.error = action.payload;
                state.sessionStatus = "unauthenticated";
            })
            .addCase(checkAdminSession.pending, (state) => {
                state.sessionStatus = "checking";
                state.sessionError = null;
            })
            .addCase(checkAdminSession.fulfilled, (state, action) => {
                state.admin = action.payload;
                state.isAuthenticated = true;
                state.sessionStatus = "authenticated";
                state.sessionError = null;
            })
            .addCase(checkAdminSession.rejected, (state, action) => {
                state.admin = null;
                state.isAuthenticated = false;

                if (action.payload?.unauthorized) {
                    state.sessionStatus = "unauthenticated";
                    state.sessionError = null;
                } else {
                    state.sessionStatus = "error";
                    state.sessionError =
                        action.payload?.message ||
                        "Unable to verify your admin session. Please try again.";
                }
            })
            .addCase(adminLogout.pending, (state) => {
                state.logoutStatus = "loading";
                state.error = null;
            })
            .addCase(adminLogout.fulfilled, (state) => {
                state.admin = null;
                state.isAuthenticated = false;
                state.status = "idle";
                state.error = null;
                state.sessionStatus = "unauthenticated";
                state.sessionError = null;
                state.logoutStatus = "succeeded";
            })
            .addCase(adminLogout.rejected, (state, action) => {
                state.logoutStatus = "failed";
                state.error =
                    action.payload || "Unable to complete admin logout.";
            });
    },
});

export const { clearAdminAuthError } = adminAuthSlice.actions;
export default adminAuthSlice.reducer;
