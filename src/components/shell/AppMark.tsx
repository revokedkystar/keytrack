import { BRAND_COLORS } from "@/lib/brand";

type AppMarkProps = { size: number };

/** App icon artwork, rendered to PNG by next/og. Inline styles are required by the renderer. */
export function AppMark({ size }: AppMarkProps): React.ReactElement {
  const stroke = Math.round(size * 0.07);
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: BRAND_COLORS.black,
      }}
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 100 100" fill="none">
        <polyline
          points="8,78 34,56 54,66 88,24"
          stroke={BRAND_COLORS.white}
          strokeWidth={(stroke / size) * 100 * 1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="88" cy="24" r="9" fill={BRAND_COLORS.red} />
      </svg>
    </div>
  );
}
