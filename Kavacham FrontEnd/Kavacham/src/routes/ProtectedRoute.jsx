import { Outlet, Navigate } from "react-router";
import { useLocation } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { checkAdminSession } from "../features/admin/adminAuthSlice";

function AdminSessionMessage({ message, role = "status", onRetry }) {
    return (
        <main className="admin-login-page">
            <section className="admin-login-card" role={role}>
                <div className="admin-login-header">
                    <h1>Kerala MVD e-Challan</h1>
                    <p>{message}</p>
                </div>
                {onRetry && (
                    <button
                        type="button"
                        className="admin-login-submit"
                        onClick={onRetry}
                    >
                        Try again
                    </button>
                )}
            </section>
        </main>
    );
}

export function ProtectedUserRoutes() {
    const location = useLocation();
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/"
                replace
                state={{ from: location }}
            />
        );
    }

    return <Outlet />;
}

export function UserGuestRoute() {
    const location = useLocation();
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

    if (!isAuthenticated) {
        return <Outlet />;
    }

    const intendedPath = location.state?.from?.pathname;
    const destination = ["/userhome", "/userprofile"].includes(intendedPath)
        ? intendedPath
        : "/userhome";

    return <Navigate to={destination} replace />;
}

export function ProtectedAdminRoutes() {
    const dispatch = useDispatch();
    const location = useLocation();
    const { isAuthenticated, sessionStatus, sessionError } = useSelector(
        (state) => state.adminAuth
    );

    if (sessionStatus === "idle" || sessionStatus === "checking") {
        if (sessionStatus === "checking" && isAuthenticated) {
            return <Outlet />;
        }

        return <AdminSessionMessage message="Verifying admin session..." />;
    }

    if (sessionStatus === "error") {
        return (
            <AdminSessionMessage
                message={sessionError}
                role="alert"
                onRetry={() => dispatch(checkAdminSession())}
            />
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/admin-login"
                replace
                state={{ from: location }}
            />
        );
    }

    return <Outlet />;
}

export function PublicAdminRoutes() {
    const location = useLocation();
    const { isAuthenticated, sessionStatus } = useSelector(
        (state) => state.adminAuth
    );

    if (sessionStatus === "idle" || sessionStatus === "checking") {
        return <AdminSessionMessage message="Verifying admin session..." />;
    }

    if (sessionStatus === "error") {
        return <Outlet />;
    }

    if (isAuthenticated) {
        const intendedPath = location.state?.from?.pathname;
        const destination =
            typeof intendedPath === "string" &&
            intendedPath.startsWith("/admin") &&
            !["/admin-login", "/adminlogin"].includes(intendedPath)
                ? intendedPath
                : "/adminhome";

        return <Navigate to={destination} replace />;
    }

    return <Outlet />;
}