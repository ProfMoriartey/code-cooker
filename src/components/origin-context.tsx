"use client";

import { createContext, useContext } from "react";
import { appOrigin } from "~/lib/site";

// The site's address, worked out on the server from the request, so short
// links (and the QR codes drawn from them) match on the server and in the browser.
const OriginContext = createContext("");

export function OriginProvider({ origin, children }: { origin: string; children: React.ReactNode }) {
  return <OriginContext.Provider value={origin}>{children}</OriginContext.Provider>;
}

export function useOrigin() {
  return useContext(OriginContext) || appOrigin();
}
