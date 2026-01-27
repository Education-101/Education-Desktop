import { Route } from 'react-router-dom';
import { AppRoute } from './index';

export const renderRoutes = (
  routes: AppRoute[],
  parentPath = '',
): JSX.Element[] =>
  routes.map(({ path, element: Element, index, children }) => {
    const fullPath = path ? `${parentPath}/${path}` : parentPath || 'index';
    const routeKey = index ? `${fullPath}-index` : fullPath;

    if (index) {
      return <Route key={routeKey} index element={<Element />} />;
    }

    return (
      <Route key={routeKey} path={path} element={<Element />}>
        {children && renderRoutes(children, fullPath)}
      </Route>
    );
  });

