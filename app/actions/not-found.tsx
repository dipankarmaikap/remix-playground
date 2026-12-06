import { css } from "remix/component";

import { routes } from "../routes.ts";
import { theme } from "../ui/public/theme.ts";
import { NO_STORE } from "../utils/response-headers.ts";
import { Document } from "./document.tsx";

const pageStyle = css({
  minBlockSize: "100dvh",
  display: "grid",
  placeContent: "center",
  gap: theme.spacing["3"],
  padding: theme.spacing["8"],
  fontFamily: theme.font.family.base,
  lineHeight: theme.font.lineHeight.normal,
  color: theme.color["gray-900"],
  backgroundColor: theme.color["gray-100"],
});

const eyebrowStyle = css({
  margin: 0,
  fontSize: theme.font.size.sm,
  fontWeight: theme.font.weight.semibold,
  color: theme.color["gray-600"],
});

const headingStyle = css({
  margin: 0,
  fontSize: theme.font.size["2xl"],
  lineHeight: theme.font.lineHeight.tight,
});

const bodyStyle = css({
  margin: 0,
  maxInlineSize: "32rem",
  color: theme.color["gray-600"],
});

const homeLinkStyle = css({
  color: theme.color["blue-600"],
  textUnderlineOffset: "0.2em",
  "&:hover": { textDecorationThickness: "2px" },
});

export function NotFoundPage() {
  return () => (
    <Document title="Page not found - Remix Playground">
      <main mix={pageStyle}>
        <p mix={eyebrowStyle}>404</p>
        <h1 mix={headingStyle}>Page not found</h1>
        <p mix={bodyStyle}>
          The page you requested doesn&rsquo;t exist or may have moved.
        </p>
        <p mix={css({ margin: 0 })}>
          <a href={routes.home.href()} mix={homeLinkStyle}>
            Go home
          </a>
        </p>
      </main>
    </Document>
  );
}

export function renderNotFound(context: {
  render(node: unknown, init?: ResponseInit): Response;
}) {
  return context.render(<NotFoundPage />, {
    status: 404,
    headers: NO_STORE,
  });
}
