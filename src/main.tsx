import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { needsPhone, Phone } from "./Phone";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");
createRoot(root).render(
  <StrictMode>{needsPhone() ? <Phone /> : <App />}</StrictMode>,
);
