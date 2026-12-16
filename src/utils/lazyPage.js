import { lazy } from "react";

const RETRY_DELAY_MS = 1000;

// Loads a page only when it is opened, and tries once more if the
// download fails on a slow or unstable connection.
export const lazyPage = (load) =>
  lazy(() =>
    load().catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      return load();
    }),
  );
