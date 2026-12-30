import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { checkAdminSession } from "./adminAuthSlice";
import {
  getAdminCitizens,
  getAdminOfficers,
  updateAdminAccountStatus,
} from "../../services/adminManagementService";

function getErrorMessage(error) {
  const status = error.response?.status;
  const data = error.response?.data;
  const backendMessage =
    data?.message ||
    data?.detail ||
    (typeof data === "string" ? data : null);

  if (status === 400) {
    return backendMessage || "The account status request was invalid.";
  }
  if (status === 401) {
    return "Your session expired before the request completed. Please retry the action.";
  }
  if (status === 403) {
    return backendMessage || "You are not allowed to change this account.";
  }
  if (status === 404) {
    return backendMessage || "The account could not be found.";
  }
  if (status >= 500) {
    return "The server could not update this account. Please try again.";
  }
  if (!error.response) {
    return "Unable to reach the admin server. Check your connection and try again.";
  }

  return backendMessage || "Unable to update the account status.";
}

function getAccountKey(accountType, userId) {
  return `${accountType}:${userId}`;
}

function getAccountListErrorMessage(error, accountType) {
  const accountName = accountType === "officer" ? "officer" : "citizen";
  const status = error.response?.status;
  const data = error.response?.data;
  const backendMessage =
    data?.message ||
    data?.detail ||
    (typeof data === "string" ? data : null);

  if (status === 401) {
    return "Your admin session expired. Please sign in again.";
  }
  if (status === 403) {
    return backendMessage || `You are not allowed to view ${accountName} accounts.`;
  }
  if (status === 404) {
    return `The requested ${accountName} page does not exist.`;
  }
  if (status >= 500) {
    return `The server could not load ${accountName} accounts. Please try again.`;
  }
  if (!error.response) {
    return error.message || "Unable to reach the admin server.";
  }

  return backendMessage || `Unable to load ${accountName} accounts.`;
}

async function requestAdminAccounts(accountType, page) {
  const getAccounts =
    accountType === "officer" ? getAdminOfficers : getAdminCitizens;
  const response = await getAccounts(page);

  if (
    !response ||
    !Number.isInteger(response.count) ||
    !Array.isArray(response.results)
  ) {
    throw new Error("The server returned an invalid citizen list.");
  }

  return {
    accountType,
    page,
    count: response.count,
    next: response.next,
    previous: response.previous,
    results: response.results,
  };
}

export const loadAdminAccounts = createAsyncThunk(
  "adminManagement/loadAccounts",
  async ({ accountType, page = 1 }, { dispatch, rejectWithValue }) => {
    if (!["citizen", "officer"].includes(accountType)) {
      return rejectWithValue("The account type for this request is invalid.");
    }

    try {
      return await requestAdminAccounts(accountType, page);
    } catch (error) {
      if (error.response?.status === 401) {
        const sessionResult = await dispatch(checkAdminSession());

        if (checkAdminSession.fulfilled.match(sessionResult)) {
          try {
            return await requestAdminAccounts(accountType, page);
          } catch (retryError) {
            return rejectWithValue(
              getAccountListErrorMessage(retryError, accountType)
            );
          }
        }
      }

      return rejectWithValue(getAccountListErrorMessage(error, accountType));
    }
  },
  {
    condition: ({ accountType }, { getState }) => {
      const list = getState().adminManagement.accountLists[accountType];
      return Boolean(list) && !list.loading;
    },
  }
);

export const changeAdminAccountStatus = createAsyncThunk(
  "adminManagement/changeAccountStatus",
  async ({ accountType, userId, action }, { dispatch, rejectWithValue }) => {
    if (!["citizen", "officer"].includes(accountType)) {
      return rejectWithValue("The account type for this request is invalid.");
    }
    if (!["block", "unblock"].includes(action)) {
      return rejectWithValue("The requested account action is invalid.");
    }
    if (!Number.isInteger(Number(userId)) || Number(userId) < 1) {
      return rejectWithValue("A valid user ID is required to update this account.");
    }

    try {
      const response = await updateAdminAccountStatus({
        accountType,
        userId: Number(userId),
        action,
      });

      if (typeof response?.is_active !== "boolean") {
        return rejectWithValue(
          "The server response did not include the updated account status."
        );
      }

      return {
        accountType,
        userId: response.user_id ?? Number(userId),
        isActive: response.is_active,
        message: response.message,
      };
    } catch (error) {
      if (error.response?.status === 401) {
        await dispatch(checkAdminSession());
      }
      return rejectWithValue(getErrorMessage(error));
    }
  },
  {
    condition: ({ accountType, userId }, { getState }) => {
      const key = getAccountKey(accountType, userId);
      return !getState().adminManagement.pendingByAccount[key];
    },
  }
);

const adminManagementSlice = createSlice({
  name: "adminManagement",
  initialState: {
    accounts: {
      citizen: [],
      officer: [],
    },
    accountLists: {
      citizen: {
        count: 0,
        next: null,
        previous: null,
        page: 1,
        loading: false,
        error: null,
      },
      officer: {
        count: 0,
        next: null,
        previous: null,
        page: 1,
        loading: false,
        error: null,
      },
    },
    pendingByAccount: {},
    feedback: {
      citizen: { error: null, successMessage: null },
      officer: { error: null, successMessage: null },
    },
  },
  reducers: {
    setCitizenAccounts: (state, action) => {
      state.accounts.citizen = action.payload;
    },
    setOfficerAccounts: (state, action) => {
      state.accounts.officer = action.payload;
    },
    clearManagementFeedback: (state, action) => {
      const accountType = action.payload;
      if (state.feedback[accountType]) {
        state.feedback[accountType].error = null;
        state.feedback[accountType].successMessage = null;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadAdminAccounts.pending, (state, action) => {
        const { accountType } = action.meta.arg;
        state.accountLists[accountType].loading = true;
        state.accountLists[accountType].error = null;
        state.accounts[accountType] = [];
      })
      .addCase(loadAdminAccounts.fulfilled, (state, action) => {
        const { accountType, page, count, next, previous, results } =
          action.payload;
        state.accounts[accountType] = results;
        state.accountLists[accountType].count = count;
        state.accountLists[accountType].next = next;
        state.accountLists[accountType].previous = previous;
        state.accountLists[accountType].page = page;
        state.accountLists[accountType].loading = false;
        state.accountLists[accountType].error = null;
      })
      .addCase(loadAdminAccounts.rejected, (state, action) => {
        const { accountType } = action.meta.arg;
        state.accountLists[accountType].loading = false;
        state.accountLists[accountType].error =
          action.payload || `Unable to load ${accountType} accounts.`;
      })
      .addCase(changeAdminAccountStatus.pending, (state, action) => {
        const { accountType, userId } = action.meta.arg;
        state.pendingByAccount[getAccountKey(accountType, userId)] = true;
        state.feedback[accountType].error = null;
        state.feedback[accountType].successMessage = null;
      })
      .addCase(changeAdminAccountStatus.fulfilled, (state, action) => {
        const { accountType, userId, isActive, message } = action.payload;
        delete state.pendingByAccount[getAccountKey(accountType, action.meta.arg.userId)];

        const accounts = state.accounts[accountType];
        const account = accounts.find(
          (item) =>
            String(item.user_id ?? item.user?.id ?? item.id) === String(userId)
        );

        if (account) {
          account.is_active = isActive;
          account.status = isActive ? "Active" : "Blocked";
        }

        state.feedback[accountType].successMessage =
          message || `Account successfully ${isActive ? "unblocked" : "blocked"}.`;
      })
      .addCase(changeAdminAccountStatus.rejected, (state, action) => {
        const { accountType, userId } = action.meta.arg;
        delete state.pendingByAccount[getAccountKey(accountType, userId)];
        state.feedback[accountType].error =
          action.payload || "Unable to update the account status.";
      });
  },
});

export const {
  clearManagementFeedback,
  setCitizenAccounts,
  setOfficerAccounts,
} = adminManagementSlice.actions;

export default adminManagementSlice.reducer;
