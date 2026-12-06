import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import { media, theme } from "../ui/styles.ts";
import { Document } from "./document.tsx";

export interface ShellProps {
  children?: RemixNode;
  heading: string;
  intro?: string;
  title?: string;
}

// Shell-only styles stay in the module that owns the markup; only styles used
// by more than one page live in app/ui/styles.ts.
const pageStyle = css({
  boxSizing: "border-box",
  minBlockSize: "100dvh",
  margin: 0,
  paddingBlock: `clamp(${theme.spacing["6"]}, 5vw, ${theme.spacing["12"]})`,
  paddingInline: theme.spacing["5"],
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: theme.color["gray-100"],
  color: theme.color["gray-900"],
  fontFamily: theme.font.family.base,
  lineHeight: theme.font.lineHeight.normal,
  WebkitFontSmoothing: "antialiased",
  MozOsxFontSmoothing: "grayscale",
  "& *, & *::before, & *::after": { boxSizing: "border-box" },
});

const cardStyle = css({
  inlineSize: "100%",
  maxInlineSize: "27.5rem",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  paddingBlock: `clamp(${theme.spacing["6"]}, 4vw, ${theme.spacing["8"]})`,
  paddingInline: `clamp(${theme.spacing["5"]}, 4vw, ${theme.spacing["8"]})`,
  borderRadius: theme.radius.lg,
  // The card boundary is perceivable, not purely decorative: use the same
  // 3:1 control token so the border stays clearly visible.
  border: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  background: theme.color.white,
});

const headerStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["1.5"],
});

const headingStyle = css({
  margin: 0,
  fontSize: theme.font.size.xl,
  lineHeight: theme.font.lineHeight.tight,
  letterSpacing: theme.font.letterSpacing.tight,
  textWrap: "balance",
});

const introStyle = css({
  margin: 0,
  color: theme.color["gray-600"],
  textWrap: "pretty",
});

export function Shell(handle: Handle<ShellProps>) {
  return () => {
    let { children, heading, intro, title } = handle.props;

    return (
      <Document title={title}>
        <main mix={pageStyle}>
          <div mix={cardStyle}>
            <div mix={headerStyle}>
              <h1 mix={headingStyle}>{heading}</h1>
              {intro ? <p mix={introStyle}>{intro}</p> : null}
            </div>
            {children}
          </div>
        </main>
      </Document>
    );
  };
}
