import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";

// Mitigation for facebook/react#17256:
// Browser extensions (translators, reading tools, password managers) can
// mutate the DOM inside React's root — e.g. wrapping text nodes in <font>
// tags or injecting tooltips. React's reconciler then crashes with
// "NotFoundError: Failed to execute 'removeChild'/'insertBefore' on 'Node'"
// because the node it tracked is no longer where it expects.
// React cannot fix this from the library side, so we defensively no-op the
// failing DOM ops instead of letting the whole app unmount.
if (typeof Node !== "undefined" && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      // Node was already detached/reparented by an external script.
      // Keeping it in the tree (instead of throwing) is harmless: React
      // will recreate the correct content on the next render.
      console.warn("Skipped removeChild for externally mutated node", child);
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, child: Node | null): T {
    if (child && child.parentNode !== this) {
      console.warn("Skipped insertBefore for externally mutated node", child);
      return node;
    }
    return originalInsertBefore.call(this, node, child) as T;
  };
}

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
