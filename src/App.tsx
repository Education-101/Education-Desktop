import { HashRouter, Routes } from "react-router-dom";
import { Suspense } from "react";
import { routes } from "./routes";
import { renderRoutes } from "./routes/renderRoutes";
import Spinner from "./components/Spinner";
import AuthGate from "./components/AuthGate";

function App() {
  return (
    <AuthGate>
      <HashRouter>
        <Suspense fallback={<Spinner />}>
          <Routes>{renderRoutes(routes)}</Routes>
        </Suspense>
      </HashRouter>
    </AuthGate>
  );
}

export default App;
