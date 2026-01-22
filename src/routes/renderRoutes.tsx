import { Route } from "react-router-dom";
import { AppRoute } from "./index";

export const renderRoutes = (routes: AppRoute[]): JSX.Element[] =>
  routes.map(({ path, element: Element, index, children }) => (
    <Route
      key={path ?? (index ? "index" : Math.random())}
      path={index ? undefined : path} // index route must NOT have path
      index={index}
      element={<Element />}
    >
      {children && renderRoutes(children)}
    </Route>
  ));
