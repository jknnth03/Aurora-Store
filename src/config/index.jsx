import React, { Suspense } from "react";
import Layout from "../components/layout/Layout.jsx";
import NoAccess from "../components/noaccess/NoAccess.jsx";
import PageLoader from "../components/pageloader/PageLoader.jsx";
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

  return (
    <Layout>
      {allowed ? (
        // The key shows the loader on every page change instead of leaving the
        // previous page on screen while the next one downloads.
        <Suspense key={location.pathname} fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      ) : (
        <NoAccess />
      )}
    </Layout>
  );
};

export default PrivateRoutes;
