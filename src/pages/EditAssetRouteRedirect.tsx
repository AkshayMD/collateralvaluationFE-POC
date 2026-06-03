import { Navigate, useParams } from 'react-router-dom';

/**
 * Legacy URL `/assets/edit/:id` — open the edit wizard as a dialog on Active Assets.
 */
const EditAssetRouteRedirect = () => {
  const { id } = useParams();
  return <Navigate to="/credit/assets/active" replace state={{ openEditAsset: id ?? '' }} />;
};

export default EditAssetRouteRedirect;
