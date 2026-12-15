import React from "react";
import Layout from "../components/layout/Layout.jsx";
import NoAccess from "../components/noaccess/NoAccess.jsx";
import { Outlet, Navigate, useLocation, useMatches } from "react-router";
import { useSelector } from "react-redux";
import { selectCurrentToken } from "../app/authSlice.js";
import { getStoredUser, hasPermission } from "../utils/permissions.js";

const PrivateRoutes = () => {
  const token = useSelector(selectCurrentToken);
  const location = useLocation();
  const permissionId = useMatches().at(-1)?.handle?.permission;

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const allowed = hasPermission(getStoredUser(), permissionId);

  return <Layout>{allowed ? <Outlet /> : <NoAccess />}</Layout>;
};

export default PrivateRoutes;
