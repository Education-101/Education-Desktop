import { Navigate } from 'react-router-dom';

/** Unknown address (old link, typo): back to the dashboard instead of a blank page. */
const NotFound = () => <Navigate to="/" replace />;

export default NotFound;
