import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import content from "../../content/portfolio.json";
import type { Portfolio } from "../schema/portfolio";
import { PortfolioView } from "../components/PortfolioView";
import "../styles/index.css";

// content/portfolio.json is validated against the schema at build time (see vite.config.ts),
// so the public site doesn't need to ship the validator.
const data = content as unknown as Portfolio;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <PortfolioView data={data} />
    </MotionConfig>
  </StrictMode>,
);
