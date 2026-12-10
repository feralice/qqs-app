import type { ReactNode } from "react";

import { LayoutWidthContext } from "./layout";

export function LayoutProvider({ width, children }: { width: number; children: ReactNode }) {
  return <LayoutWidthContext.Provider value={width}>{children}</LayoutWidthContext.Provider>;
}
