import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { DEMO } from "./lib/mode";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-500.css";
import "@fontsource/instrument-sans/latin-600.css";
import "./index.css";

const connexion = DEMO ? import("./contexts/AuthDemo") : import("./contexts/AuthServeur");

connexion.then(({ AuthProvider }) => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App AuthProvider={AuthProvider} />
    </React.StrictMode>
  );
});
