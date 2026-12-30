import AccountManagementPage from "./AccountManagementPage";

function getOfficerUserId(officer) {
  return officer.user_id ?? officer.user?.id;
}

const columns = [
  {
    key: "user_id",
    label: "User ID",
    render: (officer) => officer.user_id,
  },
  {
    key: "username",
    label: "Username",
    render: (officer) => officer.username || "Not provided",
  },
  {
    key: "officer_id",
    label: "Officer ID",
    render: (officer) => officer.officer_id || "Not provided",
  },
  {
    key: "email",
    label: "Email",
    render: (officer) => officer.email || "Not provided",
  },
  {
    key: "phone_no",
    label: "Mobile Number",
    render: (officer) => officer.phone_no || "Not provided",
  },
  {
    key: "designation",
    label: "Designation",
    render: (officer) => officer.designation || "Not provided",
  },
  {
    key: "rto",
    label: "RTO",
    render: (officer) => officer.rto || "Not provided",
  },
  {
    key: "station",
    label: "Station",
    render: (officer) => officer.station || "Not provided",
  },
  {
    key: "officer_status",
    label: "Officer Status",
    render: (officer) => officer.officer_status || "Not provided",
  },
];

export default function OfficerManagement() {
  return (
    <AccountManagementPage
      accountType="officer"
      title="Officer Management"
      description="View officer accounts and manage their access to Kavacham."
      columns={columns}
      getUserId={getOfficerUserId}
      emptyMessage="No officer accounts found."
    />
  );
}
