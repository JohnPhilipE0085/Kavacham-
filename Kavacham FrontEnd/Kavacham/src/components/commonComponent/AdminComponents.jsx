
import { NavLink } from "react-router";
import "./AdminStyle.css";

const navigationItems = [
  { name: "Overview", path: "/admin-home", icon: "▦" },
  { name: "Pending Challans", path: "", icon: "▣", count: 148 },
  { name: "Paid Challans", path: "", icon: "▤" },
  { name: "Rejected Challans", path: "", icon: "⊗" },
  { name: "Citizen Users", path: "/admin-citizens", icon: "♧" },
  { name: "MVD Officers", path: "/admin-officers", icon: "♙" },
  { name: "Profile", path: "/admin-profile", icon: "♙" },
];

export function AdminNavbar() {
  return (
    <aside className="admin-sidebar">

      {/* BRAND */}
      <div className="admin-sidebar-brand">
        <div className="admin-brand-logo">
          <svg
            width="25"
            height="25"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2 20 5v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5l8-3Z" />
            <path d="M12 8v4" />
            <path d="M12 15h.01" />
          </svg>
        </div>

        <div className="admin-brand-text">
          <h2>Kerala MVD</h2>
          <p>Super Admin Portal</p>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="admin-sidebar-nav">
        {navigationItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.path === "/admin-home"}
            className={({ isActive }) =>
              `admin-nav-link ${item.path && isActive ? "active" : ""}`
            }
          >
            <span className="admin-nav-icon">{item.icon}</span>

            <span className="admin-nav-name">{item.name}</span>

            {item.count && (
              <span className="admin-nav-count">{item.count}</span>
            )}
          </NavLink>
        ))}
      </nav>

    </aside>
  );
}

export default AdminNavbar;




