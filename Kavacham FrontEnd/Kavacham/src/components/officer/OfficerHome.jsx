
import { Outlet } from "react-router";
import { useSelector } from "react-redux";
import { OfficerNavbar } from "../../components/commonComponent/OfficerComponents";
import "./OfficerLogin.css";

export function OfficerHome() {
  return (
    <div className="officer-layout">
      {/* Sidebar - rendered only once */}
      <OfficerNavbar />

      {/* Page content */}
      <main className="officer-main">
        <Outlet />
      </main>
    </div>
  );
}

export function OfficerDashboard() {
  const officer = useSelector((state) => state.officerAuth.officer);
  const name = officer?.name?.trim() || "MVD Officer";

  return (
    <div className="officer-profile-content">
      <header className="officer-page-header">
        <div>
          <h1>Officer Dashboard</h1>
          <p>Welcome back, {name}.</p>
        </div>
      </header>

      <section className="officer-profile-card">
        <h2>Officer Information</h2>
        <div className="officer-profile-divider" />
        <div className="officer-details-grid">
          <div className="officer-detail">
            <label>Officer ID</label>
            <p className="officer-monospace">
              {officer?.officer_id || "Not provided"}
            </p>
          </div>
          <div className="officer-detail">
            <label>Designation</label>
            <p>{officer?.designation || "Not provided"}</p>
          </div>
          <div className="officer-detail">
            <label>Assigned RTO</label>
            <p>{officer?.rto || "Not provided"}</p>
          </div>
          <div className="officer-detail">
            <label>Official Email</label>
            <p>{officer?.email || "Not provided"}</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function OfficerProfile() {
  const officer = useSelector((state) => state.officerAuth.officer);
  const name = officer?.name?.trim() || "MVD Officer";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const statistics = [
    { title: "Total Reviewed", value: "—", color: "default" },
    { title: "Approved", value: "—", color: "approved" },
    { title: "Rejected", value: "—", color: "rejected" },
    { title: "Pending", value: "—", color: "pending" },
  ];

  return (
    <div className="officer-profile-content">
      {/* Page Header */}
      <div className="officer-page-header">
        <div>
          <h1>Officer Profile</h1>
          <p>
            Official Kerala MVD inspecting officer credentials
            (managed by Super Admin)
          </p>
        </div>
      </div>

      {/* Profile Card */}
      <section className="officer-profile-card">
        <div className="officer-profile-header">
          <div className="officer-avatar">
            <span>{initials}</span>
          </div>
          <div className="officer-heading">
            <div className="officer-name-row">
              <h2>{name}</h2>
              <span className="officer-status">
                Active
              </span>
            </div>
            <p>
              {officer?.designation || "MVD Officer"} · {officer?.rto || "RTO not provided"}
            </p>
          </div>
        </div>

        <div className="officer-profile-divider" />

        {/* Officer Details */}
        <div className="officer-details-grid">
          <div className="officer-detail">
            <label>Officer ID</label>
            <p className="officer-monospace">
              {officer?.officer_id || "Not provided"}
            </p>
          </div>

          <div className="officer-detail">
            <label>RTO</label>
            <p>{officer?.rto || "Not provided"}</p>
          </div>

          <div className="officer-detail">
            <label>Official Email</label>
            <p>{officer?.email || "Not provided"}</p>
          </div>

          <div className="officer-detail">
            <label>Designation</label>
            <p>{officer?.designation || "Not provided"}</p>
          </div>
        </div>

        <div className="officer-profile-divider" />

        <p className="officer-profile-note">
          Officer profile details and RTO assignment are read-only and
          managed by the State Super Admin.
        </p>
      </section>

      {/* Statistics */}
      <section className="officer-statistics">
        {statistics.map((item) => (
          <div
            className={`officer-stat-card ${item.color}`}
            key={item.title}
          >
            <p>{item.title}</p>
            <h2>{item.value}</h2>
          </div>
        ))}
      </section>

    </div>
  );
}
