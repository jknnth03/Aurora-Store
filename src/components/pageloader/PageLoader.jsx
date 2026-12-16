import CircularProgress from "@mui/material/CircularProgress";
import "./PageLoader.scss";

const PageLoader = () => (
  <div className="page-loader" role="status" aria-label="Loading page">
    <CircularProgress size={36} color="inherit" />
  </div>
);

export default PageLoader;
