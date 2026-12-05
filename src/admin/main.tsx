import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import { EditorApp } from "./EditorApp";
import "../styles/index.css";

document.documentElement.classList.add("editor-mode");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <EditorApp />
    </MotionConfig>
  </StrictMode>,
);
