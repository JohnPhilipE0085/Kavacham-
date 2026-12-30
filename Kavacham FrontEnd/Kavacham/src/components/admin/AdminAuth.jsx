
import { useState } from "react";
import { useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  adminLogin,
  checkAdminSession,
  clearAdminAuthError,
} from "../../features/admin/adminAuthSlice";
import "./AdminLogin.css";

export function AdminLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    status,
    error: apiError,
    sessionError,
  } = useSelector((state) => state.adminAuth);
  const loading = status === "loading";
  const [userinput, setUserinput] = useState({
    username: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [validationError, setValidationError] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;

    setUserinput((prev) => ({
      ...prev,
      [name]: value,
    }));
    setValidationError("");
    dispatch(clearAdminAuthError());
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setValidationError("");

    if (!userinput.username.trim() || !userinput.password) {
      setValidationError("Please enter your username and password.");
      return;
    }

    if (loading) {
      return;
    }

    await dispatch(adminLogin({
      ...userinput,
      username: userinput.username.trim(),
    }));
  }

  return (
    <div className="admin-login-page">

      <div className="admin-login-card">

        {/* LOGO */}
        <div className="admin-login-logo">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3Z" />
            <path d="m9.5 12 1.7 1.7 3.5-4" />
          </svg>
        </div>

        {/* HEADER */}
        <div className="admin-login-header">
          <h1>Kerala MVD e-Challan</h1>
          <p>
            Sign in to your State Super Admin portal
          </p>
        </div>

        {/* ROLE */}
        <div className="admin-role-container">
          <div className="admin-role-active">
            State Super Admin
          </div>
        </div>

        {/* LOGIN FORM */}
        <form onSubmit={handleSubmit}>

          {/* USERNAME */}
          <div className="admin-form-group">
            <label htmlFor="admin-username">
              Admin Username
            </label>

            <input
              id="admin-username"
              type="text"
              name="username"
              placeholder="admin"
              value={userinput.username}
              onChange={handleChange}
              autoComplete="username"
              required
              disabled={loading}
            />
          </div>

          {/* PASSWORD */}
          <div className="admin-form-group">

            <div className="admin-password-heading">
              <label htmlFor="admin-password">
                Password
              </label>

              <button
                type="button"
                className="admin-forgot-button"
                onClick={() => navigate("/adminforgotpassword")}
              >
                Forgot password?
              </button>
            </div>

            <div className="admin-password-wrapper">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={userinput.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
                disabled={loading}
              />

              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24">
                    <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                    <path d="M9.9 5.2A11 11 0 0 1 12 5c5.5 0 9 7 9 7a14 14 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.1 0 2.1-.2 3-.5" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* ERROR */}
          {(validationError || apiError || sessionError) && (
            <p className="admin-login-error" role="alert">
              {validationError || apiError || sessionError}
            </p>
          )}

          {sessionError && (
            <button
              type="button"
              className="admin-forgot-button admin-session-retry"
              onClick={() => dispatch(checkAdminSession())}
            >
              Retry session check
            </button>
          )}

          {/* SUBMIT */}
          <button
            type="submit"
            className="admin-login-submit"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Sign In to Admin Portal"}
          </button>

        </form>

      </div>
    </div>
  );
}

export default AdminLogin;
