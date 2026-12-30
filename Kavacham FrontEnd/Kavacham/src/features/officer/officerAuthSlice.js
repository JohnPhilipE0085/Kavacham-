import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
    officerLoginRequest,
    officerLogoutRequest,
    officerSessionRequest,
} from "../../services/officerAuthService";

function getApiErrorMessage(error) {
    const status = error.response?.status;
    const data = error.response?.data;

    if (status === 400) {
        const messages =
            data && typeof data === "object"
                ? ["username", "password", "non_field_errors"]
                      .flatMap((field) => {
                          const value = data[field];
                          return Array.isArray(value)
                              ? value.flat(Infinity)
                              : [value];
                      })
                      .filter((value) => typeof value === "string")
                : [];
        return messages.join(" ") || "Check the username and password fields.";
    }

    if (status === 401) {
        return "Invalid username or password.";
    }

    if (status === 403) {
        return "This account is not authorized for officer access or is inactive.";
    }

    if (status >= 500) {
        return "The officer server encountered an error. Please try again.";
    }

    if (!error.response) {
        return error.code === "ECONNABORTED"
            ? "The request timed out. Please try again."
            : "Unable to reach the officer server. Check your connection and try again.";
    }

    return "Officer sign-in failed. Please try again.";
}

export const officerLogin = createAsyncThunk(
    "officerAuth/login",
    async (credentials, { rejectWithValue }) => {
        try {
            const data = await officerLoginRequest(credentials);
            if (!data?.officer) {
                return rejectWithValue(
                    "The login response did not include officer details."
                );
            }

            return data.officer;
        } catch (error) {
            return rejectWithValue(getApiErrorMessage(error));
        }
    },
    {
        condition: (_, { getState }) =>
            getState().officerAuth.status !== "loading",
    }
);

export const checkOfficerSession = createAsyncThunk(
    "officerAuth/checkSession",
    async (_, { rejectWithValue }) => {
        try {
            const data = await officerSessionRequest();
            if (!data?.officer) {
                return rejectWithValue({
                    message: "The session response did not include officer details.",
                });
            }

            return data.officer;
        } catch (error) {
            if ([401, 403].includes(error.response?.status)) {
                return rejectWithValue({ unauthorized: true });
            }

            return rejectWithValue({
                message: !error.response
                    ? "Unable to reach the officer server. Check your connection and try again."
                    : "Unable to verify the officer session. Please try again.",
            });
        }
    },
    {
        condition: (_, { getState }) =>
            getState().officerAuth.sessionStatus !== "loading",
    }
);

export const officerLogout = createAsyncThunk(
    "officerAuth/logout",
    async (_, { rejectWithValue }) => {
        try {
            await officerLogoutRequest();
            return true;
        } catch (error) {
            if (error.response?.status === 403) {
                return rejectWithValue(
                    "Logout could not be verified. Refresh the page and try again."
                );
            }
            return rejectWithValue(getApiErrorMessage(error));
        }
    },
    {
        condition: (_, { getState }) =>
            getState().officerAuth.logoutStatus !== "loading",
    }
);

const initialState = {
    officer: null,
    isAuthenticated: false,
    status: "idle",
    error: null,
    sessionStatus: "idle",
    sessionError: null,
    logoutStatus: "idle",
};

const officerAuthSlice = createSlice({
    name: "officerAuth",
    initialState,
    reducers: {
        clearOfficerAuthError: (state) => {
            state.error = null;
            state.sessionError = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(officerLogin.pending, (state) => {
                state.status = "loading";
                state.error = null;
            })
            .addCase(officerLogin.fulfilled, (state, action) => {
                state.officer = action.payload;
                state.isAuthenticated = true;
                state.status = "succeeded";
                state.error = null;
                state.sessionStatus = "complete";
                state.sessionError = null;
            })
            .addCase(officerLogin.rejected, (state, action) => {
                state.isAuthenticated = false;
                state.officer = null;
                state.status = "failed";
                state.error =
                    action.payload || "Officer sign-in failed. Please try again.";
            })
            .addCase(checkOfficerSession.pending, (state) => {
                state.sessionStatus = "loading";
                state.sessionError = null;
            })
            .addCase(checkOfficerSession.fulfilled, (state, action) => {
                state.officer = action.payload;
                state.isAuthenticated = true;
                state.sessionStatus = "complete";
                state.sessionError = null;
            })
            .addCase(checkOfficerSession.rejected, (state, action) => {
                state.officer = null;
                state.isAuthenticated = false;

                if (action.payload?.unauthorized) {
                    state.sessionStatus = "complete";
                    state.sessionError = null;
                } else {
                    state.sessionStatus = "error";
                    state.sessionError =
                        action.payload?.message ||
                        "Unable to verify the officer session. Please try again.";
                }
            })
            .addCase(officerLogout.pending, (state) => {
                state.logoutStatus = "loading";
                state.error = null;
            })
            .addCase(officerLogout.fulfilled, () => ({
                ...initialState,
                sessionStatus: "complete",
                logoutStatus: "succeeded",
            }))
            .addCase(officerLogout.rejected, (state, action) => {
                state.logoutStatus = "failed";
                state.error =
                    action.payload || "Logout failed. Please try again.";
            });
    },
});

export const { clearOfficerAuthError } = officerAuthSlice.actions;
export default officerAuthSlice.reducer;
