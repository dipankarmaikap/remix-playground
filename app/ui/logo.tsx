import { css, type Handle } from "remix/component";
import { theme } from "./public/theme.ts";

const brandStyle = css({
  color: theme.color["gray-900"],
  fontSize: theme.font.size.lg,
  fontWeight: theme.font.weight.semibold,
  lineHeight: theme.font.lineHeight.tight,
  textDecoration: "none",
  marginBlock: theme.spacing["2"],
  marginInline: theme.spacing["2"],
});

export interface LogoProps {
  name?: string;
}

export function Logo(handle: Handle<LogoProps>) {
  return () => {
    let { name = "MyApp" } = handle.props;
    return (
      <div
        mix={css({
          display: "flex",
          alignItems: "center",
          gap: theme.spacing["2"],
          userSelect: "none",
        })}
      >
        <span
          mix={css({
            background: theme.color["gray-900"],
            color: theme.color.white,
            inlineSize: "2rem",
            blockSize: "2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: theme.radius.md,
          })}
        >
          A
        </span>
        <p mix={[brandStyle]}>{name}</p>
      </div>
    );
  };
}
