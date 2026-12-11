import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import type { Page } from "./lib/types";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root tidak ditemukan");
const page = (root.dataset.page === "log" ? "log" : "home") as Page;

createRoot(root).render(
  <StrictMode>
    <App page={page} />
  </StrictMode>,
);
