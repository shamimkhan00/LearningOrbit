"use client";

import { useEffect } from "react";

// export default function AbortErrorGuard() {
//   useEffect(() => {
//     const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
//       const reason = event.reason as { name?: string; message?: string } | undefined;
//       if (reason?.name === "AbortError" || reason?.message?.includes("signal is aborted")) {
//         event.preventDefault();
//       }
//     };

//     window.addEventListener("unhandledrejection", handleUnhandledRejection);
//     return () => window.removeEventListener("unhandledrejection", handleUnhandledRejection);
//   }, []);

//   return null;
// }
