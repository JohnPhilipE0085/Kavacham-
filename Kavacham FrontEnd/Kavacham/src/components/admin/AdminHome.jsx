
import AdminNavbar from "../../components/commonComponent/AdminComponents";
import "./AdminLogin.css";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";
import {
  adminLogout,
  checkAdminSession,
} from "../../features/admin/adminAuthSlice";
import { getAdminProfileRequest } from "../../services/adminAuthService";

const overviewCards = []
const recentChallans=[]
const challanCards = []

const rtoStations = [
  { name: "KL-07 Ernakulam", amount: "₹11,40,000", percentage: 80 },
  { name: "KL-01 Thiruvananthapuram", amount: "₹8,92,000", percentage: 60 },
  { name: "KL-11 Kozhikode", amount: "₹6,85,000", percentage: 50 },
  { name: "KL-08 Thrissur", amount: "₹4,78,000", percentage: 40 },
];

export function AdminHome() {
  return (
    <div className="admin-layout">

      {/* SIDEBAR */}
      <AdminNavbar />

      {/* MAIN CONTENT */}
      <main className="admin-main-content">

        {/* TOP HEADER */}
        <header className="admin-dashboard-header">
          <div>
            <h1>Admin Dashboard Overview</h1>
            <p>
              Statewide helmet-violation challans, revenue, and commission payouts
            </p>
          </div>

          <div className="admin-header-actions">
            <button className="admin-date-button">
              November 2026
            </button>

            <button className="admin-rto-button">
              🌐 All Kerala RTOs
            </button>
          </div>
        </header>

        <div className="admin-dashboard-content">

          {/* TOP SUMMARY CARDS */}
          <section className="admin-overview-grid">
            {overviewCards.map((card) => (
              <div className="admin-overview-card" key={card.title}>
                <div className="admin-card-top">
                  <div>
                    <p>{card.title}</p>
                    <h2>{card.value}</h2>
                  </div>

                  <div className={`admin-card-icon ${card.type}`}>
                    {card.icon}
                  </div>
                </div>

                <span className="admin-card-description">
                  {card.description}
                </span>
              </div>
            ))}
          </section>

          {/* CHALLAN SUMMARY CARDS */}
          <section className="admin-challan-grid">
            {challanCards.map((card) => (
              <div className="admin-challan-card" key={card.title}>

                <div className="admin-challan-top">
                  <div>
                    <p>{card.title}</p>
                    <h2>{card.value}</h2>
                  </div>

                  <div className={`admin-card-icon ${card.type}`}>
                    {card.icon}
                  </div>
                </div>

                <div className="admin-challan-footer">
                  <span>{card.description}</span>
                  <a href={card.link}>View Details →</a>
                </div>

              </div>
            ))}
          </section>

          {/* LOWER DASHBOARD */}
          <section className="admin-dashboard-lower">

            {/* RECENT ACTIVITY */}
            <div className="admin-recent-section">

              <div className="admin-section-heading">
                <h2>Recent Challan Activity</h2>
                <button>View All</button>
              </div>

              <div className="admin-table-wrapper">
                <table className="admin-challan-table">
                  <thead>
                    <tr>
                      <th>Challan ID</th>
                      <th>Vehicle & RTO</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentChallans.map((challan) => (
                      <tr key={challan.id}>
                        <td>
                          <strong>{challan.id}</strong>
                          <small>{challan.date}</small>
                        </td>

                        <td>
                          <strong>{challan.vehicle}</strong>
                          <small>{challan.rto}</small>
                        </td>

                        <td>
                          <strong>{challan.amount}</strong>
                          <small>{challan.commission}</small>
                        </td>

                        <td>
                          <span
                            className={`admin-status ${challan.status.toLowerCase()}`}
                          >
                            {challan.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>

            {/* RIGHT SIDE */}
            <div className="admin-dashboard-right">

              {/* TOP RTO STATIONS */}
              <section className="admin-rto-card">
                <div className="admin-section-heading">
                  <h2>Top RTO Stations</h2>
                  <span>By Revenue</span>
                </div>

                <div className="admin-rto-list">
                  {rtoStations.map((station) => (
                    <div className="admin-rto-item" key={station.name}>
                      <div className="admin-rto-details">
                        <span>{station.name}</span>
                        <strong>{station.amount}</strong>
                      </div>

                      <div className="admin-progress-track">
                        <div
                          className="admin-progress-bar"
                          style={{ width: `${station.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* AI STATUS */}
              <section className="admin-ai-card">
                <div className="admin-section-heading">
                  <h2>Citizen Reporter AI Status</h2>
                  <span>1,420 Active</span>
                </div>

                <div className="admin-ai-grid">
                  <div className="admin-ai-status good">
                    <p>Good</p>
                    <h3>984</h3>
                  </div>

                  <div className="admin-ai-status average">
                    <p>Average</p>
                    <h3>318</h3>
                  </div>

                  <div className="admin-ai-status bad">
                    <p>Bad</p>
                    <h3>118</h3>
                  </div>
                </div>
              </section>

            </div>
          </section>

        </div>
      </main>
    </div>
  );
}



function getAdminInitials(fullName) {
  const name = String(fullName ?? "").trim();

  if (!name) {
    return "--";
  }

  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatAdminPhoneNumber(phoneNo) {
  const phone = String(phoneNo ?? "").trim();

  if (!phone) {
    return "Not provided";
  }

  if (phone.startsWith("+")) {
    return phone;
  }

  const digits = phone.replace(/\D/g, "");
  return digits.length === 10
    ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
    : phone;
}

function getAdminProfileErrorMessage(error) {
  const status = error.response?.status;

  if (status === 400) {
    const data = error.response?.data;
    const validationErrors =
      data && typeof data === "object"
        ? Object.entries(data).flatMap(([field, messages]) => {
            const fieldMessages = Array.isArray(messages)
              ? messages
              : [messages];

            return fieldMessages
              .filter((message) => typeof message === "string")
              .map((message) => `${field}: ${message}`);
          })
        : [];

    return validationErrors.length
      ? `Profile data validation failed: ${validationErrors.join(" ")}`
      : "The server rejected the admin profile data.";
  }

  if (status === 404) {
    return "Your admin profile could not be found.";
  }

  if (status === 403) {
    return "Your account is not authorized to view this profile.";
  }

  if (error.isAxiosError && !error.response) {
    return "Unable to connect to the admin server. Check your connection and try again.";
  }

  return "Unable to load your admin profile. Please try again.";
}

export function AdminProfile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { logoutStatus, error: logoutError } = useSelector(
    (state) => state.adminAuth
  );
  const loggingOut = logoutStatus === "loading";
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileStatus, setProfileStatus] = useState("loading");
  const [profileError, setProfileError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [formData, setFormData] = useState({ email: "", phone: "" });

  const stats = [
    { label: 'MVD Admins', value: '42', variant: 'default' },
    { label: 'Citizen Users', value: '1,284', variant: 'blue' },
    { label: 'Pending Challans', value: '148', variant: 'orange' },
    { label: 'Paid Revenue', value: '₹18.4L', variant: 'green' },
  ];

  useEffect(() => {
    let isMounted = true;

    async function fetchProfile(retryAfterSession = true) {
      try {
        const data = await getAdminProfileRequest();

        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Invalid admin profile response.");
        }

        if (isMounted) {
          setProfile(data);
          setFormData({
            email: data.email || "",
            phone: data.phone_no || "",
          });
          setProfileStatus("succeeded");
          setProfileError("");
        }
      } catch (requestError) {
        if (requestError.response?.status === 401 && retryAfterSession) {
          const sessionResult = await dispatch(checkAdminSession());

          if (checkAdminSession.fulfilled.match(sessionResult)) {
            await fetchProfile(false);
          }
          return;
        }

        if (isMounted) {
          setProfileStatus("failed");
          setProfileError(getAdminProfileErrorMessage(requestError));
        }
      }
    }

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [dispatch, retryCount]);

  const handleSave = (event) => {
    event.preventDefault();
    setProfile((previousProfile) => ({
      ...previousProfile,
      email: formData.email,
      phone_no: formData.phone,
    }));
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFormData({
      email: profile.email || "",
      phone: profile.phone_no || "",
    });
    setIsEditing(false);
  };

  const handleLogout = async () => {
    const result = await dispatch(adminLogout());
    if (adminLogout.fulfilled.match(result)) {
      navigate("/admin-login", { replace: true });
    }
  };

  return (
    <div className="admin-layout">
      <AdminNavbar />
      <div className="sap-container admin-main-content">
        <header className="sap-header">
          <div className="sap-header-titles">
            <h1 className="sap-title">Super Admin Profile</h1>
            <p className="sap-subtitle">
              State Transport Commissionerate authority, contact credentials, and statewide oversight
            </p>
          </div>

          <button
            type="button"
            className="sap-logout-btn"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>{loggingOut ? "Logging Out..." : "Log Out"}</span>
          </button>
        </header>

        {logoutError && (
          <p className="sap-logout-error" role="alert">
            {logoutError}
          </p>
        )}

        <main className="sap-content">
          {profileStatus === "loading" && (
            <section className="sap-profile-card" role="status">
              Loading admin profile...
            </section>
          )}

          {profileStatus === "failed" && (
            <section className="sap-profile-card" role="alert">
              <p>{profileError}</p>
              <button
                type="button"
                className="sap-save-btn"
                onClick={() => {
                  setProfileStatus("loading");
                  setProfileError("");
                  setRetryCount((count) => count + 1);
                }}
              >
                Try Again
              </button>
            </section>
          )}

          {profileStatus === "succeeded" && profile && (
            <section className="sap-profile-card">
              <div className="sap-card-top">
                <div className="sap-identity">
                  <div className="sap-avatar">
                    <span aria-hidden="true">
                      {getAdminInitials(profile.full_name)}
                    </span>
                  </div>

                  <div className="sap-identity-info">
                    <div className="sap-name-row">
                      <h2 className="sap-name">
                        {profile.full_name || "Not provided"}
                      </h2>
                      <span className="sap-role-badge">
                        {profile.role || "Not provided"}
                      </span>
                    </div>
                    <p className="sap-designation">
                      Admin ID: {profile.admin_id || "Not provided"}
                    </p>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    className="sap-edit-btn"
                    onClick={() => setIsEditing(true)}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                    </svg>
                    <span>Edit Contact</span>
                  </button>
                )}
              </div>

              <hr className="sap-divider" />

              {isEditing ? (
                <form className="sap-edit-form" onSubmit={handleSave}>
                  <div className="sap-details-grid">
                    <div className="sap-detail-item">
                      <span className="sap-detail-label">Admin ID</span>
                      <span className="sap-detail-value sap-mono">
                        {profile.admin_id || "Not provided"}
                      </span>
                    </div>

                    <div className="sap-detail-item">
                      <span className="sap-detail-label">Role</span>
                      <span className="sap-detail-value">
                        {profile.role || "Not provided"}
                      </span>
                    </div>

                    <div className="sap-detail-item">
                      <label htmlFor="sap-email" className="sap-detail-label">
                        Official Email
                      </label>
                      <input
                        id="sap-email"
                        type="email"
                        className="sap-input"
                        value={formData.email}
                        onChange={(event) =>
                          setFormData({
                            ...formData,
                            email: event.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="sap-detail-item">
                      <label htmlFor="sap-phone" className="sap-detail-label">
                        Phone Number
                      </label>
                      <input
                        id="sap-phone"
                        type="text"
                        className="sap-input sap-mono"
                        value={formData.phone}
                        onChange={(event) =>
                          setFormData({
                            ...formData,
                            phone: event.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="sap-form-actions">
                    <button
                      type="button"
                      className="sap-cancel-btn"
                      onClick={handleCancel}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="sap-save-btn">
                      Save Changes
                    </button>
                  </div>
                </form>
              ) : (
                <div className="sap-details-grid">
                  <div className="sap-detail-item">
                    <span className="sap-detail-label">Admin ID</span>
                    <span className="sap-detail-value sap-mono">
                      {profile.admin_id || "Not provided"}
                    </span>
                  </div>

                  <div className="sap-detail-item">
                    <span className="sap-detail-label">Role</span>
                    <span className="sap-detail-value">
                      {profile.role || "Not provided"}
                    </span>
                  </div>

                  <div className="sap-detail-item">
                    <span className="sap-detail-label">Official Email</span>
                    <span className="sap-detail-value">
                      {profile.email || "Not provided"}
                    </span>
                  </div>

                  <div className="sap-detail-item">
                    <span className="sap-detail-label">Phone Number</span>
                    <span className="sap-detail-value sap-mono">
                      {formatAdminPhoneNumber(profile.phone_no)}
                    </span>
                  </div>
                </div>
              )}

              <hr className="sap-divider" />

              <p className="sap-privileges-note">
                State Super Admin privileges include provisioning MVD Admin accounts, auditing AI
                pre-screening thresholds, and overseeing statewide e-Challan collections.
              </p>
            </section>
          )}

          <section className="sap-stats-grid">
            {stats.map((stat) => (
              <div key={stat.label} className="sap-stat-card">
                <span className={`sap-stat-label sap-label-${stat.variant}`}>
                  {stat.label}
                </span>
                <span className={`sap-stat-value sap-value-${stat.variant}`}>
                  {stat.value}
                </span>
              </div>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}


