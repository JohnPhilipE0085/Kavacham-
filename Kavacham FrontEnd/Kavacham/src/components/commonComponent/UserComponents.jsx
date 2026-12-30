import { NavLink, redirect, useNavigate } from "react-router";
import "./Style.css"

import { GoogleLogin } from '@react-oauth/google';
import { useRef,useState,useEffect  } from "react";
import { googleLogin, logout } from "../../features/auth/authSlice";
import { useDispatch, useSelector } from "react-redux";

export function Navbar() {
  const username=useSelector((state)=>state.auth?.user?.username)
  return (
    <header className="profile-navbar">

      <div className="profile-brand">
        <div className="profile-brand-icon">
          <span>♢</span>
        </div>

        <div>
          <h2 className="logo-text">Kerala MVD Citizen Watch</h2>
          <p>KL-07 Ernakulam · Citizen Portal</p>
        </div>
      </div>

      <nav className="profile-nav-links">

        <NavLink
          to="/userhome"
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          Report Violation
        </NavLink>

        <NavLink
          to=""
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          My Reports
        </NavLink>

        <NavLink
          to=""
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          My Challans
        </NavLink>

        <NavLink
          to=""
          className={({ isActive }) =>
            isActive ? "nav-link active" : "nav-link"
          }
        >
          ▤ &nbsp; Chat
        </NavLink>

        <NavLink
          to="/userprofile"
          className={({ isActive }) =>
            isActive ? "profile-nav-user active" : "profile-nav-user"
          }
        >
          {username} <span>⌄</span>
        </NavLink>

      </nav>
    </header>
  );
}

export function GoogleLoginButton({ onAuthSuccess, redirectTo = "/userhome" }) {

    const wrapperRef = useRef(null);
    const [buttonWidth, setButtonWidth] = useState(280);

    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        const wrapper = wrapperRef.current;

        if (!wrapper) return;

        const updateButtonWidth = () => {
            const nextWidth = Math.min(
                280,
                Math.floor(wrapper.clientWidth)
            );

            if (nextWidth > 0) {
                setButtonWidth(nextWidth);
            }
        };

        updateButtonWidth();

        const observer = new ResizeObserver(updateButtonWidth);
        observer.observe(wrapper);

        return () => observer.disconnect();

    }, []);

    const handleSuccess = async (credentialResponse) => {

        try {

            const result = await dispatch(
                googleLogin(credentialResponse.credential)
            ).unwrap();

            console.log("Google login successful");

            if (onAuthSuccess) {
                onAuthSuccess(result);
            }

            navigate(redirectTo, { replace: true });

        } catch (error) {

            console.error("Google login failed:", error);

        }
    };

    const handleError = () => {
        console.log("Google login failed");
    };

    return (
        <div className="google-login-wrapper" ref={wrapperRef}>

            <GoogleLogin
                onSuccess={handleSuccess}
                onError={handleError}
                theme="outline"
                size="large"
                shape="pill"
                text="signin_with"
                width={String(buttonWidth)}
            />

        </div>
    );
}

export function LogoutButton() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await dispatch(logout()).unwrap();
            navigate("/", { replace: true });
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    return (
        <button className="logout-btn" onClick={handleLogout}>
      <span>Logout</span>
</button>
    );
}


export default Navbar;