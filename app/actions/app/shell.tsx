import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import type { UserOrganization } from "../../data/organizations.ts";
import type { AuthIdentity } from "../../data/identity.ts";
import type { Organization, User } from "../../data/tables.ts";
import { focusRingStyle, media, theme } from "../../ui/styles.ts";
import { Document } from "../document.tsx";
import { Sidebar, type SidebarCurrent } from "./sidebar.tsx";
import type { CreateOrganizationDrawerState } from "./public/create-organization-drawer.tsx";

export type PublicUser = Pick<User, "name" | "email" | "created_at">;

export interface AppShellProps {
  children?: RemixNode;
  csrfToken: string;
  current: SidebarCurrent;
  /** Present when the create-organization drawer should render open. */
  createOrganizationDrawer?: CreateOrganizationDrawerState;
  head?: RemixNode;
  title?: string;
  user: PublicUser;
  organization: Organization;
  role: string;
  organizations: UserOrganization[];
}

/** Shell props every app page shares, minus the page-chosen `current`. */
export type AppPageProps = Omit<AppShellProps, "current"> & {
  notice?: string;
};

export function shellProps(identity: AuthIdentity, csrfToken: string) {
  return {
    csrfToken,
    user: {
      name: identity.name,
      email: identity.email,
      created_at: identity.created_at,
    } satisfies PublicUser,
    organization: identity.organization,
    role: identity.role,
    organizations: identity.organizations,
  };
}

const layoutStyle = css({
  boxSizing: "border-box",
  minBlockSize: "100dvh",
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr)",
  gridTemplateAreas: '"sidebar main"',
  background: theme.color["gray-100"],
  color: theme.color["gray-900"],
  fontFamily: theme.font.family.base,
  lineHeight: theme.font.lineHeight.normal,
  WebkitFontSmoothing: "antialiased",
  MozOsxFontSmoothing: "grayscale",
  "& *, & *::before, & *::after": { boxSizing: "border-box" },
  [media.maxSm]: {
    gridTemplateColumns: "1fr",
    gridTemplateAreas: '"sidebar" "main"',
  },
});

const contentStyle = css({
  gridArea: "main",
  inlineSize: "100%",
  minInlineSize: 0,
  maxInlineSize: "80rem",
  marginInline: "auto",
  paddingBlock: `clamp(${theme.spacing["6"]}, 4vw, ${theme.spacing["12"]})`,
  paddingInline: `clamp(${theme.spacing["5"]}, 3vw, ${theme.spacing["12"]})`,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
});

// A focus-reveal variant of visuallyHiddenStyle (ui/public/styles.ts):
// fixed instead of absolute, and un-clipped on focus, so it keeps its own
// rule rather than composing the shared one.
const skipLinkStyle = css({
  position: "fixed",
  insetBlockStart: theme.spacing["3"],
  insetInlineStart: theme.spacing["3"],
  zIndex: 1,
  paddingBlock: theme.spacing["3"],
  paddingInline: theme.spacing["5"],
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-900"]}`,
  borderRadius: theme.radius.md,
  "&:not(:focus)": {
    position: "absolute",
    clipPath: "inset(50%)",
    overflow: "hidden",
    inlineSize: "1px",
    blockSize: "1px",
    margin: "-1px",
    padding: 0,
    border: 0,
    whiteSpace: "nowrap",
  },
});

export function AppShell(handle: Handle<AppShellProps>) {
  return () => {
    let {
      children,
      csrfToken,
      current,
      createOrganizationDrawer,
      head,
      title,
      organization,
      organizations,
    } = handle.props;

    return (
      <Document title={title} head={head}>
        <a href="#main-content" mix={[skipLinkStyle, focusRingStyle]}>
          Skip to main content
        </a>
        <div mix={layoutStyle}>
          <Sidebar
            csrfToken={csrfToken}
            current={current}
            createOrganizationDrawer={createOrganizationDrawer}
            organization={organization}
            organizations={organizations}
          />
          <main mix={contentStyle}>{children}</main>
        </div>
      </Document>
    );
  };
}
