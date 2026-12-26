import "@forge-orbit/armillary-theme/styles.css";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { AppearanceProvider } from "@forge-orbit/armillary";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PreviewApp } from "./PreviewApp.tsx";

const root = document.getElementById("root");
if (!root) throw new Error("#root is missing from index.html");

createRoot(root).render(
  <StrictMode>
    <AppearanceProvider>
      <ToastViewport position="bottomEnd" maxVisible={3}>
        <PreviewApp />
      </ToastViewport>
    </AppearanceProvider>
  </StrictMode>,
);
