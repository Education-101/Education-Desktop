import { Route } from "react-router-dom";
import { AppRoute } from "./index";

export const renderRoutes = (routes: AppRoute[]): JSX.Element[] =>
  routes.map(({ path, element: Element, index, children }) => {
    if (index) {
      return <Route key="index" index element={<Element />} />;
    }

    return (
      <Route key={path} path={path} element={<Element />}>
        {children && renderRoutes(children)}
      </Route>
    );
  });
