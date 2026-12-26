import { Token } from "@astryxdesign/core/Token";

/** Standalone structural label item compatible with consumer issue contracts. */
export interface LabelItem {
  id: string;
  name: string;
  color: string;
}

export type LabelTokenColor =
  | "red"
  | "pink"
  | "orange"
  | "yellow"
  | "green"
  | "teal"
  | "cyan"
  | "blue"
  | "purple"
  | "gray";

export function tokenColorForHex(hex: string): LabelTokenColor {
  switch (hex.toLowerCase()) {
    case "#d94848":
      return "red";
    case "#d6457d":
      return "pink";
    case "#e06c2b":
      return "orange";
    case "#c88a1e":
      return "yellow";
    case "#2f9e66":
      return "green";
    case "#1f8a8a":
      return "teal";
    case "#2884c8":
      return "cyan";
    case "#3b74d6":
      return "blue";
    case "#7c52d9":
      return "purple";
    case "#64748b":
      return "gray";
    default:
      return "blue";
  }
}

export interface LabelPillProps {
  label: LabelItem;
}

export function LabelPill({ label }: LabelPillProps) {
  return (
    <Token
      label={label.name}
      color={tokenColorForHex(label.color)}
      size="sm"
      data-label-id={label.id}
      data-label-name={label.name}
    />
  );
}
