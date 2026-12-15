// The Redux user is empty after a page reload, so access is read from the
// user saved at login.
export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
};

// The dashboard is open to every signed-in user. Other modules match on the
// full id ("masterlist.area") or on its last part ("area").
export const hasPermission = (user, permissionId) => {
  if (!permissionId) return true;
  const id = permissionId.toLowerCase();
  if (id === "dashboard") return true;
  const permissions = user?.role?.access_permission ?? [];
  return permissions.some((p) => {
    const granted = p.toLowerCase();
    return granted === id || granted === id.split(".").pop();
  });
};
