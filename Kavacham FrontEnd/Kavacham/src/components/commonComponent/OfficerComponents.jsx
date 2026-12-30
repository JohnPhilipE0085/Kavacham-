
import { NavLink, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { officerLogout } from "../../features/officer/officerAuthSlice";
import "./Style.css"

export function OfficerNavbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { logoutStatus, error } = useSelector((state) => state.officerAuth);
  const loggingOut = logoutStatus === "loading";

  async function handleLogout() {
    const result = await dispatch(officerLogout());
    if (officerLogout.fulfilled.match(result)) {
      navigate("/officer-login", { replace: true });
    }
  }

  return (
    <aside className="officer-sidebar">

      <div className="officer-brand">
        <div className="officer-brand-icon">♢</div>
        <div>
          <h2>Kerala MVD</h2>
          <p>e-Challan Officer Portal</p>
        </div>
      </div>

      <nav className="officer-nav">

        <NavLink to="/officerhome" className="officer-nav-link">
          <span>▣</span>
          Pending Challans
          <span className="nav-count">24</span>
        </NavLink>

        <NavLink to="" className="officer-nav-link">
          <span>✓</span>
          Approved Challans
        </NavLink>

        <NavLink to="" className="officer-nav-link">
          <span>⊗</span>
          Rejected Challans
        </NavLink>

        <NavLink to="" className="officer-nav-link">
          <span>▤</span>
          Chat
        </NavLink>

        <NavLink to="/officerhome/profile" className="officer-nav-link">
          <span>♙</span>
          Officer Profile
        </NavLink>

      </nav>

      <div className="officer-sidebar-footer">
        {error && (
          <p className="officer-logout-error" role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className="officer-logout-button"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
