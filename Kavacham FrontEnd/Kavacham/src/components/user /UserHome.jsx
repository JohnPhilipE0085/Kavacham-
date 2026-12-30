import { useNavigate } from "react-router";
import "./User.css";
import { useEffect, useState } from "react";
import { Navbar } from "../../components/commonComponent/UserComponents";
import { LogoutButton } from "../../components/commonComponent/UserComponents";
import { useDispatch } from "react-redux";
import { logout } from "../../features/auth/authSlice";
import { getUserProfile } from "../../services/user";


export function UserHome() {
  const navigate = useNavigate();
  const [reportData,setReportData]=useState([])

  const handleReportViolation = () => {
    // Replace this with your report page route later.
    navigate("/userhome");
  };

  return (
    <div className="citizen-dashboard">

      <Navbar/>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* SUMMARY CARDS */}
        <section className="dashboard-stats">

          <div className="stat-card">
            <div>
              <p className="stat-label">Total Reports</p>
              <h2>19</h2>
            </div>
            <div className="stat-icon blue">▣</div>
          </div>

          <div className="stat-card">
            <div>
              <p className="stat-label">Approved Challans</p>
              <h2 className="green-text">18</h2>
            </div>
            <div className="stat-icon green">✥</div>
          </div>

          <div className="stat-card">
            <div>
              <p className="stat-label">Commission Earned</p>
              <h2>₹1,800</h2>
            </div>
            <div className="stat-icon blue">▣</div>
          </div>

          <div className="stat-card vehicle-card">
            <div>
              <p className="stat-label">My Vehicle</p>
              <h3>KL-07-CK-4821</h3>
              <p className="vehicle-name">Honda Shine 125</p>
            </div>
            <div className="stat-icon blue">♧</div>
          </div>

        </section>

        {/* REPORT VIOLATION BANNER */}
        <section className="report-banner">
          <div className="report-banner-content">
            <h2>Report a Helmet Violation</h2>
            <p>
              Record a live 5-second video directly on the spot.
              Gallery uploads and pre-saved files are disabled to
              prevent tampering.
            </p>
          </div>

          <button
            className="record-button"
            onClick={handleReportViolation}
          >
            <span>▣</span> Record 5s Live Video
          </button>
        </section>

        {/* RECENT REPORTS */}
        <section className="recent-reports">

          <div className="reports-header">
            <h3>Recent Reported Status</h3>

            <button onClick={() => navigate("/userhome")}>
              View All Reports
            </button>
          </div>

          <div className="reports-list">
            {reportData.map((report) => (
              <div className="report-row" key={report.id}>

                <div className="report-thumbnail">
                  <span>▶</span>
                </div>

                <div className="report-information">
                  <h4>
                    {report.id}
                    <span className="report-separator">·</span>
                    {report.vehicle}
                  </h4>

                  <p>
                    {report.date} · {report.location}
                  </p>
                </div>

                <div className="report-status">
                  <span className={`status-badge ${report.type}`}>
                    {report.status}
                  </span>
                </div>

              </div>
            ))}
          </div>

        </section>

        <footer className="dashboard-footer">
          © 2026 Kerala MVD Citizen Watch · Kavacham
        </footer>

      </main>
    </div>
  );
}


function maskAccountNumber(accountNumber) {
  const digits = String(accountNumber ?? "").replace(/\D/g, "");
  return digits ? `•••• ${digits.slice(-4)}` : "";
}

function formatPhoneNumber(phoneNo) {
  const value = String(phoneNo ?? "").trim();

  if (!value) {
    return "Not provided";
  }

  if (value.startsWith("+")) {
    return value;
  }

  return `+91 ${value.replace(/^(\d{5})(\d{5})$/, "$1 $2")}`;
}

export function UserProfile() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function fetchProfile() {
      setLoading(true);
      setError("");

      try {
        const data = await getUserProfile();

        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Invalid profile response.");
        }

        const safeProfile = {
          ...data,
          bank_details: data.bank_details
            ? {
                ...data.bank_details,
                account_number: maskAccountNumber(
                  data.bank_details.account_number
                ),
              }
            : null,
        };

        if (isMounted) {
          setProfile(safeProfile);
        }
      } catch (requestError) {
        if (requestError.response?.status === 401) {
          if (!isMounted) {
            return;
          }

          const logoutResult = await dispatch(logout());

          if (logout.fulfilled.match(logoutResult) && isMounted) {
            navigate("/", { replace: true });
          } else if (isMounted) {
            setError("Your session expired, but sign-out could not be completed. Please try again.");
          }
          return;
        }

        if (isMounted) {
          let message = "Unable to load your profile. Please try again.";

          if (requestError.response?.status === 404) {
            message = "Your citizen profile could not be found.";
          } else if (requestError.isAxiosError && !requestError.response) {
            message =
              "Unable to connect to the server. Check your connection and try again.";
          }

          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [dispatch, navigate, retryCount]);

  const fullName = profile?.full_name || "Not provided";
  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "--";
  const phoneNumber = formatPhoneNumber(profile?.phone_no);
  const vehicles = Array.isArray(profile?.vehicles) ? profile.vehicles : [];

  return (
    <div className="profile-page">

      {/* NAVIGATION BAR */}
      <Navbar/>

      {/* PROFILE CONTENT */}
      <main className="profile-main">

        <div className="profile-grid">
          {loading && (
            <section className="profile-card" role="status">
              Loading your profile...
            </section>
          )}

          {!loading && error && (
            <section className="profile-card">
              <p className="detail-label" role="alert">{error}</p>
              <button
                className="change-button"
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Try again
              </button>
            </section>
          )}

          {!loading && !error && profile && (
            <>

          {/* PERSONAL INFORMATION CARD */}
          <section className="profile-card personal-card">

            <div className="personal-card-header">

              <div className="profile-avatar">
                <span>{initials}</span>
              </div>

              <div className="personal-heading">
                <div className="name-verification">
                  <h2 style={{color:"black"}}>{fullName}</h2>
                </div>

                <p>Home RTO: {profile.home_rto || "Not provided"}</p>
              </div>

              <LogoutButton/>

            </div>

            <div className="profile-divider"></div>

            <div className="contact-detail">
              <div>
                <p className="detail-label">Email Address</p>
                <h3>{profile.email || "Not provided"}</h3>
              </div>

              <button className="change-button">
                Change
              </button>
            </div>

            <div className="contact-detail">
              <div>
                <p className="detail-label">Mobile Number</p>
                <h3>{phoneNumber}</h3>
              </div>

              <button className="change-button">
                Change
              </button>
            </div>

          </section>

          {/* VEHICLE INFORMATION CARD */}
          <section className="profile-card vehicle-profile-card">

            <div className="profile-section-heading">
              <h3>
                <span className="section-icon">🏍</span>
                My Vehicles
              </h3>

              <div className="section-actions">
                <button className="edit-button">
                  Edit
                </button>

                <button className="add-vehicle-button">
                  <span>＋</span> Add Vehicle
                </button>
              </div>
            </div>

            <div className="profile-divider"></div>

            {vehicles.length > 0 ? (
              vehicles.map((vehicle, index) => (
                <div
                  className="vehicle-list-item"
                  key={vehicle.id ?? `${vehicle.vehicle_no || "vehicle"}-${index}`}
                >
                  {index > 0 && <div className="profile-divider"></div>}
                  <div className="vehicle-number-box">
                    <div>
                      <p className="detail-label">Number Plate</p>
                      <h3>{vehicle.vehicle_no || "Not provided"}</h3>
                    </div>

                    <span className="primary-badge">Vehicle {index + 1}</span>
                  </div>

                  <div className="vehicle-extra-details">
                    <div>
                      <p className="detail-label">Vehicle Model</p>
                      <h3>{vehicle.vehicle_model || "Not provided"}</h3>
                    </div>

                    <div>
                      <p className="detail-label">Registered RTO</p>
                      <h3>{vehicle.registered_rto || "Not provided"}</h3>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="detail-label">No vehicles are registered to this account.</p>
            )}

          </section>

          {/* BANK DETAILS CARD */}
          <section className="profile-card bank-profile-card">

            <div className="profile-section-heading">
              <h3>Bank Details</h3>

              <button className="edit-button">
                Edit Details
              </button>
            </div>

            <div className="profile-divider"></div>

            {profile.bank_details ? (
              <div className="bank-details-grid">
                <div>
                  <p className="detail-label">Account Number</p>
                  <h3 className="account-number">
                    {profile.bank_details.account_number || "Not provided"}
                  </h3>
                </div>

                <div>
                  <p className="detail-label">IFSC Code</p>
                  <h3>{profile.bank_details.ifsc_code || "Not provided"}</h3>
                </div>
              </div>
            ) : (
              <p className="detail-label">Bank details are not available.</p>
            )}

          </section>

            </>
          )}

        </div>

      </main>

    </div>
  );
}
