import { HashRouter, Routes } from "react-router-dom";
import { Suspense } from "react";
import { routes } from "./routes";
import { renderRoutes } from "./routes/renderRoutes";
import Spinner from "./components/Spinner";

function App() {
  return (
    <HashRouter>
      <Suspense fallback={<Spinner />}>
        <Routes>{renderRoutes(routes)}</Routes>
      </Suspense>
    </HashRouter>
  );
}

export default App;
