import { paperSchema, type Paper } from "@thecontraction/tex-editor-contracts";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { PaperEditor } from "../src/index";
import cobweb from "./cobweb.svg";
import "./main.css";
import sample from "./sample-paper.json";

/** Stands in for an app: it keeps the paper and its images in memory. */
const images = new Map([["cobweb.svg", cobweb]]);
declare global {
  interface Window {
    /** The latest paper, for the browser tests. */
    paper: Paper;
  }
}

function App() {
  const [initialPaper] = useState(() => paperSchema.parse(sample));
  window.paper ??= initialPaper;
  return (
    <PaperEditor
      initialPaper={initialPaper}
      onChange={(paper) => {
        window.paper = paperSchema.parse(paper);
      }}
      imageUrl={(file) => images.get(file)}
      uploadImage={async (file) => {
        images.set(file.name, URL.createObjectURL(file));
        return file.name;
      }}
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
