import { useEffect, useRef, useState } from "react";
import {
    clearSignupFlow,
    login,
    sendSignupOtp,
    signup,
    verifySignupOtp,
} from "../../features/auth/authSlice";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";
import "./User.css";
import { GoogleLoginButton } from "../../components/commonComponent/UserComponents";


export function UserLogin() {
    const dispatch = useDispatch();
    const [userinput, setuserinput] = useState({ username: "", password: "" });
    const [error, seterror] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const intendedPath = location.state?.from?.pathname;
    const destination = ["/userhome", "/userprofile"].includes(intendedPath)
        ? intendedPath
        : "/userhome";

    const UserSignUp = () => {
        navigate('/usersignup');
    };

    function handlechange(e) {
        const { name, value } = e.target;
        if (error) seterror("");
        setuserinput((prev) => ({ ...prev, [name]: value }));
    }

    async function Submit(e) {
        e.preventDefault();
        seterror("");
        if (!userinput.username.trim() || !userinput.password.trim()) {
            setuserinput({ username: "", password: "" });
            seterror("Cannot Leave Username or Password Blank");
        } else {
            try {
                await dispatch(login(userinput)).unwrap();
                navigate(destination, { replace: true });
            } catch (err) {
                console.error("Login error:", err);
                seterror(typeof err === "string" ? err : err?.message || "Invalid username or password");
            }
        }
    }


    return (
        <div className="auth-screen">
            <div className="auth-box auth-box--login">
                <div className="auth-top">
                    <div className="auth-brand">
                        
                         <h1 className="auth-brand-title">Kavacham</h1>
                    </div>
                    <h3>Login Page</h3>
                    <p>Sign in to report violations, track rewards, or manage your account</p>
                </div>

                <form className="auth-form" onSubmit={Submit} noValidate>
                    <div className="auth-group">
                        <label htmlFor="username">Username</label>
                        <input
                            id="username"
                            type="text"
                            name="username"
                            value={userinput.username}
                            placeholder="Vaasu123"
                            onChange={handlechange}
                        />
                    </div>

                    <div className="auth-group">
                        <div className="auth-label-row">
                            <label htmlFor="password">Password</label>
                            <Link to="/forgot-password" className="auth-link-btn">
                                Forgot password?
                            </Link>
                        </div>
                        <div className="auth-input-wrap">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={userinput.password}
                                placeholder="Enter your password"
                                onChange={handlechange}
                            />
                            <button
                                type="button"
                                className="auth-eye-btn"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                onClick={() => setShowPassword((prev) => !prev)}
                            >
                                {showPassword ? (
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
                                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.85 21.85 0 0 1-2.16 3.19" />
                                        <line x1="1" y1="1" x2="23" y2="23" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <p className="auth-alert" role="alert">
                            {error}
                        </p>
                    )}

                    <button className="auth-submit-btn" type="submit" onClick={Submit}>
                        Submit
                    </button>

                    <div className="auth-sep">
                        <span>or</span>
                    </div>
                        
                    <GoogleLoginButton redirectTo={destination}/>

                    <p className="auth-footer-text">
                        New here?{" "}
                        <button type="button" className="auth-link-btn" onClick={UserSignUp}>
                            SignUp
                        </button>
                    </p>
                </form>
            </div>
        </div>
    );
}


export function AuthBrand() {
    return (
        <div className="auth-brand signup-brand">
            <div className="auth-logo" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <circle cx="12" cy="11" r="2" fill="currentColor" />
                </svg>
            </div>
            <span className="auth-project-name">kavacham</span>
        </div>
    );
}

export function UserSignUp() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const savedPhoneNumber = useSelector((state) => state.auth.signupFlow.phoneNo);
    const isSending = useSelector((state) => state.auth.sendOtpStatus === "loading");
    const [phoneNumber, setPhoneNumber] = useState(savedPhoneNumber);
    const [error, setError] = useState("");

    function handlePhoneNumberChange(e) {
        setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
        setError("");
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
            setError("Enter a valid 10-digit Indian mobile number.");
            return;
        }

        try {
            await dispatch(sendSignupOtp(phoneNumber)).unwrap();
            navigate("/usersignup/verify");
        } catch (submitError) {
            setError(typeof submitError === "string" ? submitError : "Unable to send OTP. Please try again.");
        }
    }

    return (
        <div className="auth-screen auth-screen--signup">
            <div className="auth-box auth-box--signup">
                <div className="auth-top">
                    <AuthBrand />
                    <h1>Create Your Kavacham Account</h1>
                    <p>Enter your registered mobile number to verify your identity and continue with registration.</p>
                </div>

                <form className="auth-form signup-phone-form" onSubmit={handleSubmit} noValidate>
                    <div className="auth-group">
                        <label htmlFor="signup-phone">Mobile number</label>
                        <div className="signup-phone-control">
                            <span className="signup-country-code" aria-label="India country code">
                                +91
                            </span>
                            <input
                                id="signup-phone"
                                type="tel"
                                inputMode="numeric"
                                autoComplete="tel-national"
                                value={phoneNumber}
                                placeholder="Enter 10-digit mobile number"
                                onChange={handlePhoneNumberChange}
                                aria-invalid={Boolean(error)}
                                aria-describedby={error ? "signup-phone-error" : undefined}
                            />
                            <svg
                                className="signup-phone-icon"
                                viewBox="0 0 24 24"
                                width="20"
                                height="20"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                aria-hidden="true"
                            >
                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7A2 2 0 0 1 22 16.92z" />
                            </svg>
                        </div>
                    </div>

                    {error && (
                        <p id="signup-phone-error" className="auth-alert" role="alert">
                            {error}
                        </p>
                    )}

                    <button className="auth-submit-btn signup-submit-btn" type="submit" disabled={isSending}>
                        {isSending ? "Sending OTP..." : "Send OTP"}
                    </button>
                </form>

                <div className="signup-login-link">
                    <Link to="/">Back to login</Link>
                </div>
            </div>
        </div>
    );
}

export function UserOtpVerify() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { phoneNo, email } = useSelector((state) => state.auth.signupFlow);
    const isVerifying = useSelector((state) => state.auth.verifyOtpStatus === "loading");
    const isSending = useSelector((state) => state.auth.sendOtpStatus === "loading");
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [secondsLeft, setSecondsLeft] = useState(30);
    const [error, setError] = useState("");
    const inputRefs = useRef([]);

    useEffect(() => {
        if (!phoneNo || !email) {
            navigate("/usersignup", { replace: true });
        }
    }, [email, navigate, phoneNo]);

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
        setError("");
        const code = otp.join("");

        if (!/^\d{6}$/.test(code)) {
            setError("Enter the complete 6-digit verification code.");
            return;
        }

        try {
            await dispatch(verifySignupOtp({ phone_no: phoneNo, otp: code })).unwrap();
            navigate("/usersignup/details");
        } catch (verificationError) {
            setError(typeof verificationError === "string" ? verificationError : "Unable to verify OTP. Please try again.");
        }
    }

    async function handleResend() {
        setError("");

        try {
            await dispatch(sendSignupOtp(phoneNo)).unwrap();
            setOtp(["", "", "", "", "", ""]);
            setSecondsLeft(30);
            inputRefs.current[0]?.focus();
        } catch (resendError) {
            setError(typeof resendError === "string" ? resendError : "Unable to resend OTP. Please try again.");
        }
    }

    if (!phoneNo || !email) {
        return null;
    }

    return (
        <div className="auth-screen auth-screen--signup">
            <div className="auth-box auth-box--signup signup-otp-box">
                <div className="auth-top">
                    <AuthBrand />
                    <h1>Verify Your Mobile Number</h1>
                    <p>We've sent a 6-digit verification code to your registered email address.</p>
                    <p className="signup-email-display">Sent to <strong>{email}</strong></p>
                </div>

                <form className="auth-form signup-otp-form" onSubmit={handleVerify} noValidate>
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

                    <button className="auth-submit-btn signup-submit-btn" type="submit" disabled={isVerifying}>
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
                    onClick={() => navigate("/usersignup")}
                >
                    <span aria-hidden="true">←</span> Back to mobile number
                </button>
            </div>
        </div>
    );
}

export function UserSignupDetails() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { phoneNo, signupToken } = useSelector((state) => state.auth.signupFlow);
    const isRegistering = useSelector((state) => state.auth.registrationStatus === "loading");
    const [userinput, setUserinput] = useState({
        username: "",
        password: "",
        cpassword: "",
        account_number: "",
        ifsc_code: "",
    });
    const [error, setError] = useState("");
    const [registrationComplete, setRegistrationComplete] = useState(false);

    useEffect(() => {
        if (!registrationComplete && (!phoneNo || !signupToken)) {
            navigate("/usersignup", { replace: true });
        }
    }, [navigate, phoneNo, registrationComplete, signupToken]);

    function handleChange(e) {
        const { name, value } = e.target;
        setUserinput((current) => ({
            ...current,
            [name]: name === "ifsc_code" ? value.toUpperCase() : value,
        }));
        setError("");
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");

        if (!userinput.username.trim()) {
            setError("Username cannot be empty.");
            return;
        }

        if (userinput.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (userinput.password !== userinput.cpassword) {
            setError("Passwords do not match.");
            return;
        }

        if (!/^\d{9,18}$/.test(userinput.account_number)) {
            setError("Enter a valid bank account number.");
            return;
        }

        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(userinput.ifsc_code)) {
            setError("Enter a valid IFSC code.");
            return;
        }

        try {
            await dispatch(signup({
                phone_no: phoneNo,
                signup_token: signupToken,
                username: userinput.username.trim(),
                password: userinput.password,
                account_number: userinput.account_number,
                ifsc_code: userinput.ifsc_code,
            })).unwrap();
            setRegistrationComplete(true);
            dispatch(clearSignupFlow());
            navigate("/", { replace: true });
        } catch (signupError) {
            setError(typeof signupError === "string" ? signupError : "Signup failed. Please try again.");
        }
    }

    if (!phoneNo || !signupToken) {
        return null;
    }

    return (
        <div className="auth-screen auth-screen--signup">
            <div className="auth-box auth-box--signup signup-details-box">
                <div className="auth-top">
                    <AuthBrand />
                    <h1>Complete Your Registration</h1>
                    <p>Set up your Kavacham account and add bank details for rewards.</p>
                </div>

                <form className="auth-form signup-details-form" onSubmit={handleSubmit} noValidate>
                    <div className="auth-group">
                        <label htmlFor="signup-username">Username</label>
                        <input id="signup-username" name="username" value={userinput.username} onChange={handleChange} autoComplete="username" />
                    </div>
                    <div className="auth-row-2">
                        <div className="auth-group">
                            <label htmlFor="signup-password">Password</label>
                            <input id="signup-password" type="password" name="password" value={userinput.password} onChange={handleChange} autoComplete="new-password" />
                        </div>
                        <div className="auth-group">
                            <label htmlFor="signup-confirm-password">Confirm password</label>
                            <input id="signup-confirm-password" type="password" name="cpassword" value={userinput.cpassword} onChange={handleChange} autoComplete="new-password" />
                        </div>
                    </div>
                    <div className="auth-row-2">
                        <div className="auth-group">
                            <label htmlFor="signup-account">Bank account number</label>
                            <input id="signup-account" name="account_number" value={userinput.account_number} onChange={handleChange} inputMode="numeric" autoComplete="off" />
                        </div>
                        <div className="auth-group">
                            <label htmlFor="signup-ifsc">IFSC code</label>
                            <input id="signup-ifsc" name="ifsc_code" value={userinput.ifsc_code} onChange={handleChange} maxLength={11} autoComplete="off" />
                        </div>
                    </div>

                    {error && <p className="auth-alert" role="alert">{error}</p>}

                    <button className="auth-submit-btn signup-submit-btn" type="submit" disabled={isRegistering}>
                        {isRegistering ? "Creating account..." : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
}