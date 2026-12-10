import { createContext, useContext } from "react";
import { useWindowDimensions } from "react-native";

export type LayoutSize = "compact" | "regular";
export type Layout = { width: number; size: LayoutSize; gutter: 12 | 16 };

export const MAX_CONTENT_WIDTH = 560;
const COMPACT_LIMIT = 360;

export function layoutFor(width: number): Layout {
  return width < COMPACT_LIMIT
    ? { width, size: "compact", gutter: 12 }
    : { width, size: "regular", gutter: 16 };
}

// Permite que testes fixem a largura, já que o runner em Node não tem tela.
export const LayoutWidthContext = createContext<number | undefined>(undefined);

export function useLayout(): Layout {
  const window = useWindowDimensions();
  const fixed = useContext(LayoutWidthContext);
  return layoutFor(fixed ?? window.width);
}
