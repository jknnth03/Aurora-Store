import { Suspense } from "react";
import { Navigate } from "react-router";
import { useSelector } from "react-redux";
import { selectCurrentToken } from "../app/authSlice.js";
import PageLoader from "../components/pageloader/PageLoader.jsx";

const PublicRoute = ({ children }) => {
  const token = useSelector(selectCurrentToken);

  if (token) {
    return <Navigate to="/" replace />;
  }

  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
};

export default PublicRoute;
