import { Link } from "react-router";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import "./NoAccess.scss";

const NoAccess = () => (
  <div className="no-access">
    <LockOutlinedIcon className="no-access__icon" />
    <h2 className="no-access__title">You don't have access to this page</h2>
    <p className="no-access__message">
      Ask your administrator if you need it for your work.
    </p>
    <Link to="/" className="no-access__link">
      Go to Dashboard
    </Link>
  </div>
);

export default NoAccess;
