import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import { theme } from "./styles.ts";

const headerStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: theme.spacing["5"],
});

const titleStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["1.5"],
  minInlineSize: 0,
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

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing["3"],
});

export interface PageHeaderProps {
  heading: string;
  intro?: string;
  /** Optional page actions (buttons/links) rendered beside the heading. */
  children?: RemixNode;
}

/**
 * Page-owned heading block, rendered as the first child of a page. It owns
 * the skip-link target (`#main-content`) that the app shell links to.
 *
 * @example
 * <PageHeader heading="Clients" intro={`Clients in ${organization.name}.`}>
 *   <a mix={button()} href={newClientHref}>New client</a>
 * </PageHeader>
 */
export function PageHeader(handle: Handle<PageHeaderProps>) {
  return () => {
    let { heading, intro, children } = handle.props;
    return (
      <header mix={headerStyle}>
        <div mix={titleStyle}>
          <h1 id="main-content" tabIndex={-1} mix={headingStyle}>
            {heading}
          </h1>
          {intro ? <p mix={introStyle}>{intro}</p> : null}
        </div>
        {children ? <div mix={actionsStyle}>{children}</div> : null}
      </header>
    );
  };
}
