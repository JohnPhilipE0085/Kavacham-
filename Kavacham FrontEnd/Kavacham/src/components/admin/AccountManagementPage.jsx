import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import AdminNavbar from "../commonComponent/AdminComponents";
import {
  changeAdminAccountStatus,
  clearManagementFeedback,
  loadAdminAccounts,
} from "../../features/admin/adminManagementSlice";
import "./AdminManagement.css";

function getIsBlocked(account) {
  if (typeof account.is_active === "boolean") {
    return !account.is_active;
  }
  if (typeof account.status === "string") {
    const status = account.status.toLowerCase();
    if (status === "blocked") return true;
    if (status === "active") return false;
  }
  return null;
}

export default function AccountManagementPage({
  accountType,
  title,
  description,
  columns,
  emptyMessage,
  getUserId,
}) {
  const dispatch = useDispatch();
  const [pageByType, setPageByType] = useState({
    citizen: 1,
    officer: 1,
  });
  const currentPage = pageByType[accountType] || 1;
  const accounts = useSelector(
    (state) => state.adminManagement.accounts[accountType]
  );
  const accountList = useSelector(
    (state) => state.adminManagement.accountLists[accountType]
  );
  const pendingByAccount = useSelector(
    (state) => state.adminManagement.pendingByAccount
  );
  const { error, successMessage } = useSelector(
    (state) => state.adminManagement.feedback[accountType]
  );
  const [selectedAccount, setSelectedAccount] = useState(null);

  useEffect(() => {
    dispatch(clearManagementFeedback(accountType));
  }, [accountType, dispatch]);

  useEffect(() => {
    if (accountType === "citizen" || accountType === "officer") {
      dispatch(loadAdminAccounts({ accountType, page: currentPage }));
    }
  }, [accountType, currentPage, dispatch]);

  const openConfirmation = (account, action) => {
    dispatch(clearManagementFeedback(accountType));
    setSelectedAccount({ account, action });
  };

  const confirmStatusChange = async () => {
    if (!selectedAccount) return;

    const { account, action } = selectedAccount;
    const userId = getUserId(account);
    if (userId == null) return;

    const result = await dispatch(
      changeAdminAccountStatus({ accountType, userId, action })
    );

    if (changeAdminAccountStatus.fulfilled.match(result)) {
      setSelectedAccount(null);
    }
  };

  const selectedUserId = selectedAccount
    ? getUserId(selectedAccount.account)
    : null;
  const selectedRequestPending =
    selectedUserId != null &&
    pendingByAccount[`${accountType}:${selectedUserId}`];
  const isManagedAccount = Boolean(accountList);
  const listLoading = isManagedAccount && accountList.loading;
  const listError = isManagedAccount ? accountList.error : null;
  const accountCount = isManagedAccount ? accountList.count : accounts.length;
  const totalPages = Math.max(
    1,
    Math.ceil((accountList?.count || 0) / 50)
  );

  return (
    <div className="admin-layout">
      <AdminNavbar />
      <main className="admin-main-content">
        <header className="admin-dashboard-header">
          <div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </header>

        <div className="admin-dashboard-content">
          {error && (
            <p className="management-feedback management-error" role="alert">
              {error}
            </p>
          )}
          {successMessage && (
            <p
              className="management-feedback management-success"
              role="status"
            >
              {successMessage}
            </p>
          )}
          {listError && (
            <p className="management-feedback management-error" role="alert">
              {listError}
              <button
                type="button"
                className="management-retry"
                onClick={() =>
                  dispatch(
                    loadAdminAccounts({
                      accountType,
                      page: currentPage,
                    })
                  )
                }
                disabled={listLoading}
              >
                Retry
              </button>
            </p>
          )}

          <section className="management-card">
            <div className="admin-section-heading">
              <h2>{title}</h2>
              <span>{accountCount} accounts</span>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-challan-table management-table">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column.key}>{column.label}</th>
                    ))}
                    <th>Account Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account, index) => {
                    const userId = getUserId(account);
                    const isBlocked = getIsBlocked(account);
                    const requestPending =
                      userId != null &&
                      pendingByAccount[`${accountType}:${userId}`];

                    return (
                      <tr
                        key={
                          userId == null
                            ? `${accountType}-${index}`
                            : `${accountType}-${userId}`
                        }
                      >
                        {columns.map((column) => (
                          <td key={column.key}>
                            {column.render(account)}
                          </td>
                        ))}
                        <td>
                          {isBlocked === null ? (
                            <span className="management-status unavailable">
                              Status unavailable
                            </span>
                          ) : (
                            <span
                              className={`management-status ${
                                isBlocked ? "blocked" : "active"
                              }`}
                            >
                              {isBlocked ? "Blocked" : "Active"}
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`management-action ${
                              isBlocked ? "unblock" : "block"
                            }`}
                            disabled={
                              userId == null ||
                              isBlocked === null ||
                              requestPending
                            }
                            onClick={() =>
                              openConfirmation(
                                account,
                                isBlocked ? "unblock" : "block"
                              )
                            }
                          >
                            {requestPending
                              ? "Updating..."
                              : isBlocked
                                ? "Unblock"
                                : "Block"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {accounts.length === 0 && listLoading && (
                    <tr>
                      <td
                        colSpan={columns.length + 2}
                        className="management-empty"
                      >
                        Loading {accountType} accounts...
                      </td>
                    </tr>
                  )}
                  {accounts.length === 0 && !listLoading && !listError && (
                    <tr>
                      <td
                        colSpan={columns.length + 2}
                        className="management-empty"
                      >
                        {emptyMessage}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {isManagedAccount && (
              <nav
                className="management-pagination"
                aria-label={`${title} pages`}
              >
                <button
                  type="button"
                  className="management-page-button"
                  disabled={!accountList.previous || listLoading || listError}
                  onClick={() =>
                    setPageByType((pages) => ({
                      ...pages,
                      [accountType]: currentPage - 1,
                    }))
                  }
                >
                  Previous
                </button>
                <span aria-live="polite">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  className="management-page-button"
                  disabled={!accountList.next || listLoading || listError}
                  onClick={() =>
                    setPageByType((pages) => ({
                      ...pages,
                      [accountType]: currentPage + 1,
                    }))
                  }
                >
                  Next
                </button>
              </nav>
            )}
          </section>
        </div>
      </main>

      {selectedAccount && (
        <div
          className="management-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !selectedRequestPending
            ) {
              setSelectedAccount(null);
            }
          }}
        >
          <section
            className="management-confirmation"
            role="dialog"
            aria-modal="true"
            aria-labelledby="management-confirm-title"
          >
            <h2 id="management-confirm-title">
              Confirm {selectedAccount.action === "block" ? "Block" : "Unblock"}
            </h2>
            <p>
              {selectedAccount.action === "block"
                ? "Are you sure you want to block this account?"
                : "Are you sure you want to unblock this account?"}
            </p>
            <div className="management-modal-actions">
              <button
                type="button"
                className="management-cancel"
                onClick={() => setSelectedAccount(null)}
                disabled={selectedRequestPending}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`management-confirm ${
                  selectedAccount.action === "block" ? "block" : "unblock"
                }`}
                onClick={confirmStatusChange}
                disabled={selectedRequestPending}
              >
                {selectedRequestPending
                  ? "Processing..."
                  : selectedAccount.action === "block"
                    ? "Confirm Block"
                    : "Confirm Unblock"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
