import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";
import { ImportMap } from "remix/component/server";
import { getContext } from "remix/middleware/async-context";
import { getCspNonce } from "remix/middleware/csp";

import { scriptEntry } from "../assets.ts";
import { FormPending } from "../ui/public/form-pending.tsx";
import { rootStyleValues } from "../ui/public/theme.ts";

export interface DocumentProps {
  children?: RemixNode;
  head?: RemixNode;
  title?: string;
}

const DEFAULT_TITLE = "Remix Playground";

const rootStyle = css(rootStyleValues);

export function Document(handle: Handle<DocumentProps>) {
  return () => {
    let { children, head, title = DEFAULT_TITLE } = handle.props;
    let { href, importMap, preloads } = scriptEntry;
    let nonce = getCspNonce(getContext());

    return (
      <html lang="en" mix={rootStyle}>
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light" />
          <meta name="text-scale" content="scale" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossorigin="anonymous"
          />
          <link
            href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap"
            rel="stylesheet"
          ></link>
          <title>{title}</title>
          {head}
          <ImportMap value={importMap} nonce={nonce} />
          {preloads.map((preloadHref) => (
            <link
              key={preloadHref}
              rel="modulepreload"
              href={preloadHref}
              nonce={nonce}
            />
          ))}
          <script type="module" src={href} nonce={nonce}></script>
        </head>
        <body mix={css({ margin: 0 })}>
          {children}
          <FormPending />
        </body>
      </html>
    );
  };
}
