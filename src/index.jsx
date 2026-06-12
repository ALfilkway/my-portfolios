// src/index.jsx — web entry. Mounts the dashboard into #root.
import React from "react";
import { createRoot } from "react-dom/client";
import MyPortfolios from "./features/portfolios/MyPortfolios";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MyPortfolios />
  </React.StrictMode>
);
