import axiosInstance from "../api/axiosInstance";

const accountPaths = {
  citizen: "citizens",
  officer: "officers",
};

export async function getAdminCitizens(page = 1) {
  const response = await axiosInstance.get("/admin/citizens/", {
    params: { page },
  });

  return response.data;
}

export async function getAdminOfficers(page = 1) {
  const response = await axiosInstance.get("/admin/officers/", {
    params: { page },
  });

  return response.data;
}

export async function updateAdminAccountStatus({
  accountType,
  userId,
  action,
}) {
  const accountPath = accountPaths[accountType];
  if (!accountPath || !["block", "unblock"].includes(action)) {
    throw new Error("Invalid account status request.");
  }

  await axiosInstance.get("/admin/auth/csrf/");
  const response = await axiosInstance.patch(
    `/admin/${accountPath}/${userId}/${action}/`
  );

  return response.data;
}
