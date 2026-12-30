import AccountManagementPage from "./AccountManagementPage";

function getCitizenUserId(citizen) {
  return citizen.user_id ?? citizen.id;
}

const columns = [
  {
    key: "id",
    label: "User ID",
    render: (citizen) => citizen.id,
  },
  {
    key: "username",
    label: "Username",
    render: (citizen) => citizen.username || "Not provided",
  },
  {
    key: "email",
    label: "Email",
    render: (citizen) => citizen.email || "Not provided",
  },
  {
    key: "phone",
    label: "Mobile Number",
    render: (citizen) => citizen.phone_no || "Not provided",
  },
];

export default function CitizenManagement() {
  return (
    <AccountManagementPage
      accountType="citizen"
      title="Citizen Management"
      description="View citizen account details and manage their access to Kavacham."
      columns={columns}
      getUserId={getCitizenUserId}
      emptyMessage="No citizen accounts found."
    />
  );
}
