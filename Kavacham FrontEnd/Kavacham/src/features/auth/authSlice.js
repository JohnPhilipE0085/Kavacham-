
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  loginUser,
  GoogleLoginAPI,
  logoutUser,
  signupUser,
  requestSignupOtp,
  verifySignupOtp as verifySignupOtpRequest,
  sendForgotPasswordOtp as sendForgotPasswordOtpRequest,
  verifyForgotPasswordOtp as verifyForgotPasswordOtpRequest,
  resetPassword as resetPasswordRequest,
} from "../../services/authService";

const isAuthenticatedOnLoad =
  typeof localStorage !== "undefined" &&
  localStorage.getItem("isAuthenticated") === "true";

function getApiErrorMessage(error, fallback) {
  const data = error.response?.data;

  if (typeof data === "string") {
    return data;
  }

  if (data?.message || data?.detail) {
    return data.message || data.detail;
  }

  if (data && typeof data === "object") {
    const fieldError = Object.values(data)
      .flat(Infinity)
      .find((value) => typeof value === "string");

    if (fieldError) {
      return fieldError;
    }
  }

  return error.message || fallback;
}

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await loginUser(credentials);
      return data.user;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail || "Login failed"
      );
    }
  }
);

export const googleLogin = createAsyncThunk(
  "auth/googleLogin",
  async (credential, { rejectWithValue }) => {
    try {
      const data = await GoogleLoginAPI(credential);
      return data.user;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail || "Google login failed"
      );
    }
  }
);

export const logout = createAsyncThunk(
    "auth/logout",
    async (_, { rejectWithValue }) => {
        try {
            await logoutUser();
            return true;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message || "Logout failed"
            );
        }
    }
);

export const signup = createAsyncThunk(
    "auth/signup",
    async (signupData, { rejectWithValue }) => {
        try {
            const data = await signupUser(signupData);
            return data;
        } catch (error) {
            return rejectWithValue(getApiErrorMessage(error, "Signup failed. Please try again."));
        }
    }
);

export const sendSignupOtp = createAsyncThunk(
  "auth/sendSignupOtp",
  async (phoneNo, { rejectWithValue }) => {
    try {
      const data = await requestSignupOtp(phoneNo);

      if (!data.email) {
        return rejectWithValue("The OTP response did not include the registered email address.");
      }

      return { phoneNo, email: data.email };
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Unable to send OTP. Please try again."));
    }
  }
);

export const verifySignupOtp = createAsyncThunk(
  "auth/verifySignupOtp",
  async (verificationData, { rejectWithValue }) => {
    try {
      const data = await verifySignupOtpRequest(verificationData);

      if (!data.signup_token) {
        return rejectWithValue("OTP verification response did not include a signup token.");
      }

      return data.signup_token;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Unable to verify OTP. Please try again."));
    }
  }
);

export const sendForgotPasswordOtp = createAsyncThunk(
  "auth/sendForgotPasswordOtp",
  async (email, { rejectWithValue }) => {
    try {
      await sendForgotPasswordOtpRequest(email);
      return email;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Unable to send a verification code. Please try again."));
    }
  }
);

export const verifyForgotPasswordOtp = createAsyncThunk(
  "auth/verifyForgotPasswordOtp",
  async (verificationData, { rejectWithValue }) => {
    try {
      const data = await verifyForgotPasswordOtpRequest(verificationData);

      if (typeof data.reset_token !== "string" || !data.reset_token) {
        return rejectWithValue("OTP verification response did not include a reset token.");
      }

      return data.reset_token;
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Unable to verify OTP. Please try again."));
    }
  }
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (resetData, { rejectWithValue }) => {
    try {
      return await resetPasswordRequest(resetData);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Unable to reset your password. Please try again."));
    }
  }
);


const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: null,
    isAuthenticated: isAuthenticatedOnLoad,
    status: "idle",
    error: null,
    signupFlow: {
      phoneNo: "",
      email: "",
      signupToken: "",
    },
    sendOtpStatus: "idle",
    verifyOtpStatus: "idle",
    registrationStatus: "idle",
    passwordResetFlow: {
      email: "",
      resetToken: "",
    },
    sendResetOtpStatus: "idle",
    verifyResetOtpStatus: "idle",
    resetPasswordStatus: "idle",
  },

  reducers: {
    clearSignupFlow: (state) => {
      state.signupFlow = {
        phoneNo: "",
        email: "",
        signupToken: "",
      };
      state.sendOtpStatus = "idle";
      state.verifyOtpStatus = "idle";
      state.registrationStatus = "idle";
    },
    clearPasswordResetFlow: (state) => {
      state.passwordResetFlow = {
        email: "",
        resetToken: "",
      };
      state.sendResetOtpStatus = "idle";
      state.verifyResetOtpStatus = "idle";
      state.resetPasswordStatus = "idle";
    },
  },

  extraReducers: (builder) => {
    builder
      // Normal login
      .addCase(login.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.status = "succeeded";
        localStorage.setItem("isAuthenticated","true")
      })
      .addCase(login.rejected, (state, action) => {
        state.user = null;
        state.isAuthenticated = false;
        state.status = "failed";
        state.error = action.payload;
        localStorage.setItem("isAuthenticated", "false");
      })

      // Google login
      .addCase(googleLogin.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.status = "succeeded";
        localStorage.setItem("isAuthenticated", "true");
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })

      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.status = "idle";
        state.error = null;

      localStorage.setItem("isAuthenticated","false");
      })

      .addCase(signup.pending, (state) => {
          state.status = "loading";
          state.registrationStatus = "loading";
          state.error = null;
      })
      .addCase(signup.fulfilled, (state) => {
          state.status = "succeeded";
          state.registrationStatus = "succeeded";
          state.error = null;
      })
      .addCase(signup.rejected, (state, action) => {
          state.status = "failed";
          state.registrationStatus = "failed";
          state.error = action.payload;
      })

      .addCase(sendSignupOtp.pending, (state, action) => {
        state.sendOtpStatus = "loading";
        state.signupFlow.signupToken = "";

        if (state.signupFlow.phoneNo !== action.meta.arg) {
          state.signupFlow.phoneNo = action.meta.arg;
          state.signupFlow.email = "";
        }
      })
      .addCase(sendSignupOtp.fulfilled, (state, action) => {
        state.sendOtpStatus = "succeeded";
        state.signupFlow.phoneNo = action.payload.phoneNo;
        state.signupFlow.email = action.payload.email;
      })
      .addCase(sendSignupOtp.rejected, (state) => {
        state.sendOtpStatus = "failed";
      })

      .addCase(verifySignupOtp.pending, (state) => {
        state.verifyOtpStatus = "loading";
      })
      .addCase(verifySignupOtp.fulfilled, (state, action) => {
        state.verifyOtpStatus = "succeeded";
        state.signupFlow.signupToken = action.payload;
      })
      .addCase(verifySignupOtp.rejected, (state) => {
        state.verifyOtpStatus = "failed";
      })

      .addCase(sendForgotPasswordOtp.pending, (state, action) => {
        state.sendResetOtpStatus = "loading";
        state.passwordResetFlow.email = action.meta.arg;
        state.passwordResetFlow.resetToken = "";
        state.verifyResetOtpStatus = "idle";
        state.resetPasswordStatus = "idle";
      })
      .addCase(sendForgotPasswordOtp.fulfilled, (state, action) => {
        state.sendResetOtpStatus = "succeeded";
        state.passwordResetFlow.email = action.payload;
      })
      .addCase(sendForgotPasswordOtp.rejected, (state) => {
        state.sendResetOtpStatus = "failed";
      })

      .addCase(verifyForgotPasswordOtp.pending, (state) => {
        state.verifyResetOtpStatus = "loading";
        state.passwordResetFlow.resetToken = "";
      })
      .addCase(verifyForgotPasswordOtp.fulfilled, (state, action) => {
        state.verifyResetOtpStatus = "succeeded";
        state.passwordResetFlow.resetToken = action.payload;
      })
      .addCase(verifyForgotPasswordOtp.rejected, (state) => {
        state.verifyResetOtpStatus = "failed";
      })

      .addCase(resetPassword.pending, (state) => {
        state.resetPasswordStatus = "loading";
      })
      .addCase(resetPassword.fulfilled, (state) => {
        state.resetPasswordStatus = "succeeded";
        state.passwordResetFlow = {
          email: "",
          resetToken: "",
        };
      })
      .addCase(resetPassword.rejected, (state) => {
        state.resetPasswordStatus = "failed";
      })

  },
});

export const { clearSignupFlow, clearPasswordResetFlow } = authSlice.actions;

export default authSlice.reducer;
