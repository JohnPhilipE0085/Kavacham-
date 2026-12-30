import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router";
import { checkOfficerSession } from "../features/officer/officerAuthSlice";

function OfficerAuthRoute({ requireAuthentication }) {
    const dispatch = useDispatch();
    const {
        isAuthenticated,
        sessionStatus,
        sessionError,
    } = useSelector((state) => state.officerAuth);

    useEffect(() => {
        if (sessionStatus === "idle") {
            dispatch(checkOfficerSession());
        }
    }, [dispatch, sessionStatus]);

    if (sessionStatus === "idle" || sessionStatus === "loading") {
        return <p role="status">Verifying officer session...</p>;
    }

    if (sessionStatus === "error" && requireAuthentication) {
        return (
            <div role="alert">
                <p>{sessionError}</p>
                <button
                    type="button"
                    onClick={() => dispatch(checkOfficerSession())}
                >
                    Try again
                </button>
            </div>
        );
    }

    if (requireAuthentication && !isAuthenticated) {
        return <Navigate to="/officer-login" replace />;
    }

    if (!requireAuthentication && isAuthenticated) {
        return <Navigate to="/officerhome" replace />;
    }

    return <Outlet />;
}

export function OfficerProtectedRoute() {
    return <OfficerAuthRoute requireAuthentication />;
}

export function OfficerGuestRoute() {
    return <OfficerAuthRoute requireAuthentication={false} />;
}
