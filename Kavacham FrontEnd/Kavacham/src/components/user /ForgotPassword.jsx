import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
    clearPasswordResetFlow,
    resetPassword,
    sendForgotPasswordOtp,
    verifyForgotPasswordOtp,
} from "../../features/auth/authSlice";
import { AuthBrand } from "./UserAuth";
import "./User.css";

function PasswordResetLayout({ title, description, children, className = "" }) {
    return (
        <div className="auth-screen auth-screen--signup auth-screen--forgot">
            <div className={`auth-box auth-box--signup forgot-password-box ${className}`}>
                <div className="auth-top">
                    <AuthBrand />
                    <h1>{title}</h1>
                    <p>{description}</p>
                </div>
                {children}
            </div>
        </div>
    );
}

function maskEmail(email) {
    const [username, domain] = email.split("@");
    const visibleCharacters = username.length > 3 ? username.slice(0, 2) : "";
    return `${visibleCharacters}***@${domain}`;
}

function apiErrorText(error, fallback) {
    return typeof error === "string" ? error : fallback;
}

function PasswordField({
    id,
    label,
    value,
    onChange,
    visible,
    onToggleVisibility,
    error,
}) {
    return (
        <div className="auth-group">
            <label htmlFor={id}>{label}</label>
            <div className="auth-input-wrap">
                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={onChange}
                    autoComplete="new-password"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                />
                <button
                    type="button"
                    className="auth-eye-btn"
                    aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                    onClick={onToggleVisibility}
                >
                    {visible ? (
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.85 21.85 0 0 1-2.16 3.19" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                    )}
                </button>
            </div>
            {error && <p id={`${id}-error`} className="forgot-field-error" role="alert">{error}</p>}
        </div>
    );
}

export function ForgotPasswordEmail() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const savedEmail = useSelector((state) => state.auth.passwordResetFlow.email);
    const isSending = useSelector((state) => state.auth.sendResetOtpStatus === "loading");
    const [email, setEmail] = useState(savedEmail);
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        if (isSending) {
            return;
        }
        setError("");

        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) {
            setError("Email address is required.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            setError("Enter a valid email address.");
            return;
        }

        try {
            await dispatch(sendForgotPasswordOtp(normalizedEmail)).unwrap();
            navigate("/forgot-password/verify");
        } catch (requestError) {
            setError(apiErrorText(requestError, "Unable to send a verification code. Please try again."));
        }
    }

    return (
        <PasswordResetLayout
            title="Forgot Your Password?"
            description="No worries! Enter your registered email address and we'll send you a verification code to reset your password."
        >
            <form className="auth-form forgot-password-form" onSubmit={handleSubmit} noValidate>
                <div className="auth-group">
                    <label htmlFor="forgot-email">Email address</label>
                    <div className="auth-input-wrap forgot-email-wrap">
                        <input
                            id="forgot-email"
                            type="email"
                            name="email"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                setError("");
                            }}
                            placeholder="you@example.com"
                            autoComplete="email"
                            aria-invalid={Boolean(error)}
                            aria-describedby={error ? "forgot-email-error" : undefined}
                        />
                        <svg className="forgot-email-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <rect x="3" y="5" width="18" height="14" rx="2" />
                            <path d="m3 7 9 6 9-6" />
                        </svg>
                    </div>
                    {error && <p id="forgot-email-error" className="forgot-field-error" role="alert">{error}</p>}
                </div>

                <button className="auth-submit-btn forgot-submit-btn" type="submit" disabled={isSending}>
                    {isSending ? "Sending code..." : "Send Verification Code"}
                </button>
            </form>

            <Link
                className="signup-login-link forgot-back-link"
                to="/"
                aria-disabled={isSending}
                onClick={(e) => {
                    if (isSending) {
                        e.preventDefault();
                        return;
                    }
                    dispatch(clearPasswordResetFlow());
                }}
            >
                Back to Login
            </Link>
        </PasswordResetLayout>
    );
}

export function ForgotPasswordOtp() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const email = useSelector((state) => state.auth.passwordResetFlow.email);
    const isVerifying = useSelector((state) => state.auth.verifyResetOtpStatus === "loading");
    const isSending = useSelector((state) => state.auth.sendResetOtpStatus === "loading");
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [secondsLeft, setSecondsLeft] = useState(30);
    const [error, setError] = useState("");
    const inputRefs = useRef([]);

    useEffect(() => {
        if (!email) {
            navigate("/forgot-password", { replace: true });
        }
    }, [email, navigate]);

    useEffect(() => {
        if (secondsLeft === 0) {
            return undefined;
        }

        const timer = setTimeout(() => setSecondsLeft((remaining) => remaining - 1), 1000);
        return () => clearTimeout(timer);
    }, [secondsLeft]);

    function updateOtp(index, digits) {
        const nextDigits = digits.slice(0, 6 - index).split("");
        setOtp((currentOtp) => {
            const updatedOtp = [...currentOtp];
            nextDigits.forEach((digit, offset) => {
                updatedOtp[index + offset] = digit;
            });
            return updatedOtp;
        });

        if (nextDigits.length > 0) {
            inputRefs.current[Math.min(index + nextDigits.length, 5)]?.focus();
        }
    }

    function handleOtpChange(index, value) {
        const digits = value.replace(/\D/g, "");
        setError("");

        if (!digits) {
            setOtp((currentOtp) => currentOtp.map((digit, digitIndex) => (
                digitIndex === index ? "" : digit
            )));
            return;
        }

        updateOtp(index, digits);
    }

    function handleOtpPaste(index, e) {
        const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
        if (!digits) {
            return;
        }

        e.preventDefault();
        setError("");
        const startIndex = digits.length === 6 ? 0 : index;
        const nextOtp = ["", "", "", "", "", ""];
        digits.split("").forEach((digit, offset) => {
            nextOtp[startIndex + offset] = digit;
        });
        setOtp(nextOtp);
        inputRefs.current[Math.min(startIndex + digits.length, 5)]?.focus();
    }

    function handleOtpKeyDown(index, e) {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            e.preventDefault();
            setOtp((currentOtp) => currentOtp.map((digit, digitIndex) => (
                digitIndex === index - 1 ? "" : digit
            )));
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === "ArrowLeft" && index > 0) {
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === "ArrowRight" && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    }

    async function handleVerify(e) {
        e.preventDefault();
        if (isVerifying) {
            return;
        }
        setError("");
        const code = otp.join("");

        if (!/^\d{6}$/.test(code)) {
            setError("Enter the complete 6-digit verification code.");
            return;
        }

        try {
            await dispatch(verifyForgotPasswordOtp({ email, otp: code })).unwrap();
            navigate("/forgot-password/new-password");
        } catch (verificationError) {
            setError(apiErrorText(verificationError, "Unable to verify OTP. Please try again."));
        }
    }

    async function handleResend() {
        if (secondsLeft > 0 || isSending) {
            return;
        }
        setError("");

        try {
            await dispatch(sendForgotPasswordOtp(email)).unwrap();
            setOtp(["", "", "", "", "", ""]);
            setSecondsLeft(30);
            inputRefs.current[0]?.focus();
        } catch (resendError) {
            setError(apiErrorText(resendError, "Unable to resend the verification code. Please try again."));
        }
    }

    if (!email) {
        return null;
    }

    return (
        <PasswordResetLayout
            title="Verify Your Email"
            description="We've sent a 6-digit verification code to your registered email address."
            className="forgot-otp-box"
        >
            <p className="signup-email-display">Sent to <strong>{maskEmail(email)}</strong></p>

            <form className="auth-form forgot-password-form forgot-otp-form" onSubmit={handleVerify} noValidate>
                <div className="signup-otp-inputs" role="group" aria-label="6-digit verification code">
                    {otp.map((digit, index) => (
                        <input
                            key={index}
                            ref={(element) => {
                                inputRefs.current[index] = element;
                            }}
                            type="text"
                            inputMode="numeric"
                            autoComplete={index === 0 ? "one-time-code" : "off"}
                            maxLength={1}
                            value={digit}
                            aria-label={`OTP digit ${index + 1} of 6`}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            onPaste={(e) => handleOtpPaste(index, e)}
                        />
                    ))}
                </div>

                {error && <p className="auth-alert" role="alert">{error}</p>}

                <button className="auth-submit-btn forgot-submit-btn" type="submit" disabled={isVerifying}>
                    {isVerifying ? "Verifying..." : "Verify OTP"}
                </button>

                <div className="signup-resend-row">
                    <button
                        className="signup-text-button"
                        type="button"
                        onClick={handleResend}
                        disabled={secondsLeft > 0 || isSending}
                    >
                        Resend OTP
                    </button>
                    <span aria-live="polite">
                        {secondsLeft > 0 ? `in 00:${String(secondsLeft).padStart(2, "0")}` : ""}
                    </span>
                </div>
            </form>

            <button
                className="signup-back-button"
                type="button"
                onClick={() => navigate("/forgot-password")}
                disabled={isVerifying || isSending}
            >
                <span aria-hidden="true">←</span> Back to email
            </button>
        </PasswordResetLayout>
    );
}

export function NewPassword() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { email, resetToken } = useSelector((state) => state.auth.passwordResetFlow);
    const isResetting = useSelector((state) => state.auth.resetPasswordStatus === "loading");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [apiError, setApiError] = useState("");

    useEffect(() => {
        if (!email || !resetToken) {
            navigate(email ? "/forgot-password/verify" : "/forgot-password", { replace: true });
        }
    }, [email, navigate, resetToken]);

    async function handleSubmit(e) {
        e.preventDefault();
        if (isResetting) {
            return;
        }
        setApiError("");

        const nextErrors = {};
        if (!newPassword) {
            nextErrors.newPassword = "Password is required.";
        } else if (newPassword.length < 8) {
            nextErrors.newPassword = "Password must contain at least 8 characters.";
        }

        if (!confirmPassword) {
            nextErrors.confirmPassword = "Please confirm your password.";
        } else if (newPassword && confirmPassword !== newPassword) {
            nextErrors.confirmPassword = "Passwords do not match.";
        }

        setFieldErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        try {
            await dispatch(resetPassword({
                email,
                reset_token: resetToken,
                new_password: newPassword,
                confirm_password: confirmPassword,
            })).unwrap();
            navigate("/forgot-password/success", { replace: true });
        } catch (resetError) {
            setApiError(apiErrorText(resetError, "Unable to reset your password. Please try again."));
        }
    }

    if (!email || !resetToken) {
        return null;
    }

    return (
        <PasswordResetLayout
            title="Create New Password"
            description="Your email has been verified. Create a new password for your Kavacham account."
        >
            <form className="auth-form forgot-password-form" onSubmit={handleSubmit} noValidate>
                <PasswordField
                    id="new-password"
                    label="New Password"
                    value={newPassword}
                    onChange={(e) => {
                        setNewPassword(e.target.value);
                        setFieldErrors((current) => ({ ...current, newPassword: "" }));
                        setApiError("");
                    }}
                    visible={showNewPassword}
                    onToggleVisibility={() => setShowNewPassword((visible) => !visible)}
                    error={fieldErrors.newPassword}
                />
                <PasswordField
                    id="confirm-new-password"
                    label="Confirm New Password"
                    value={confirmPassword}
                    onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setFieldErrors((current) => ({ ...current, confirmPassword: "" }));
                        setApiError("");
                    }}
                    visible={showConfirmPassword}
                    onToggleVisibility={() => setShowConfirmPassword((visible) => !visible)}
                    error={fieldErrors.confirmPassword}
                />

                {apiError && <p className="auth-alert" role="alert">{apiError}</p>}

                <button className="auth-submit-btn forgot-submit-btn" type="submit" disabled={isResetting}>
                    {isResetting ? "Resetting password..." : "Reset Password"}
                </button>
            </form>

            <button
                className="signup-back-button"
                type="button"
                onClick={() => navigate("/forgot-password/verify")}
                disabled={isResetting}
            >
                <span aria-hidden="true">←</span> Back to OTP verification
            </button>
        </PasswordResetLayout>
    );
}

export function PasswordResetSuccess() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const resetStatus = useSelector((state) => state.auth.resetPasswordStatus);
    const [goingToLogin, setGoingToLogin] = useState(false);

    useEffect(() => {
        if (resetStatus !== "succeeded" && !goingToLogin) {
            navigate("/forgot-password", { replace: true });
        }
    }, [goingToLogin, navigate, resetStatus]);

    if (resetStatus !== "succeeded" && !goingToLogin) {
        return null;
    }

    return (
        <PasswordResetLayout
            title="Password Reset Successful!"
            description="Your password has been updated successfully. You can now log in using your new password."
            className="forgot-success-box"
        >
            <div className="forgot-success-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="m5 12 4 4L19 6" />
                </svg>
            </div>
            <button
                className="auth-submit-btn forgot-submit-btn"
                type="button"
                onClick={() => {
                    setGoingToLogin(true);
                    dispatch(clearPasswordResetFlow());
                    navigate("/", { replace: true });
                }}
            >
                Go to Login
            </button>
        </PasswordResetLayout>
    );
}
