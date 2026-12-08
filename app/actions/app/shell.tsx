import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import type { UserOrganization } from "../../data/organizations.ts";
import type { AuthIdentity } from "../../data/identity.ts";
import type { Organization, User } from "../../data/tables.ts";
import { routes } from "../../routes.ts";
import { controlBgHover } from "../../ui/public/styles.ts";
import { focusRingStyle, media, theme } from "../../ui/styles.ts";
import { SignOutForm } from "../../ui/sign-out-form.tsx";
import { Document } from "../document.tsx";
import { Logo } from "../../ui/logo.tsx";
import { OrganizationSwitcher } from "./public/organization-switcher.tsx";
import type { CreateOrganizationDrawerState } from "./public/create-organization-drawer.tsx";

export type PublicUser = Pick<User, "name" | "email" | "created_at">;

export interface AppShellProps {
  children?: RemixNode;
  csrfToken: string;
  current: "dashboard" | "clients" | "settings" | "organizations";
  /** Present when the create-organization drawer should render open. */
  createOrganizationDrawer?: CreateOrganizationDrawerState;
  heading: string;
  intro?: string;
  title?: string;
  user: PublicUser;
  organization: Organization;
  role: string;
  organizations: UserOrganization[];
}

/** Shared shell values derived from the request identity. */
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

// On narrow screens the same sidebar becomes a top row; both links and the
// sign-out control stay in one navigation tree and in the same DOM order.
const sidebarStyle = css({
  gridArea: "sidebar",
  inlineSize: "16rem",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  paddingBlock: theme.spacing["5"],
  paddingInline: theme.spacing["5"],
  background: theme.color.white,
  borderInlineEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
  [media.maxSm]: {
    inlineSize: "auto",
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing["3"],
    paddingBlock: theme.spacing["3"],
    paddingInline: theme.spacing["5"],
    borderInlineEnd: 0,
    borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  },
});

const navStyle = css({
  minInlineSize: 0,
  [media.maxSm]: { flex: "1 1 auto" },
});

const navListStyle = css({
  listStyle: "none",
  margin: 0,
  padding: 0,
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
  [media.maxSm]: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing["2"],
  },
});

// The current-page state lives in one rule behind a selector: mix classes do
// not have a reliable order-based precedence in the generated cascade.
const navLinkStyle = css({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing["3"],
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["5"],
  color: theme.color["gray-900"],
  textDecoration: "none",
  borderRadius: theme.radius.md,
  borderInlineStart: `${theme.border.width} solid transparent`,
  "&:hover": {
    background: controlBgHover,
  },
  '&[aria-current="page"]': {
    fontWeight: theme.font.weight.semibold,
    background: `color-mix(in oklab, ${theme.color["gray-500"]} 10%, ${theme.color.white})`,
  },
  [media.forcedColors]: {
    '&[aria-current="page"]': {
      color: "CanvasText",
      background: "Canvas",
      borderInlineStartColor: "Highlight",
    },
  },
  [media.maxSm]: {
    paddingInline: theme.spacing["3"],
  },
});

const footerStyle = css({
  marginBlockStart: "auto",
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["3"],
  [media.maxSm]: {
    marginBlockStart: 0,
    marginInlineStart: "auto",
    flexDirection: "row",
    alignItems: "center",
  },
});

const contentStyle = css({
  gridArea: "main",
  inlineSize: "100%",
  minInlineSize: 0,
  maxInlineSize: "52rem",
  marginInline: "auto",
  paddingBlock: `clamp(${theme.spacing["6"]}, 4vw, ${theme.spacing["12"]})`,
  paddingInline: `clamp(${theme.spacing["5"]}, 3vw, ${theme.spacing["8"]})`,
});

const panelStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  paddingBlock: `clamp(${theme.spacing["6"]}, 3vw, ${theme.spacing["8"]})`,
  paddingInline: `clamp(${theme.spacing["5"]}, 3vw, ${theme.spacing["8"]})`,
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.lg,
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

const navIconStyle = css({
  flex: "none",
  pointerEvents: "none",
});

function NavIcon(handle: Handle<{ children?: RemixNode }>) {
  return () => (
    <svg
      aria-hidden="true"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      mix={navIconStyle}
    >
      {handle.props.children}
    </svg>
  );
}

export function AppShell(handle: Handle<AppShellProps>) {
  return () => {
    let {
      children,
      csrfToken,
      current,
      createOrganizationDrawer,
      heading,
      intro,
      title,
      organization,
      organizations,
    } = handle.props;

    return (
      <Document title={title}>
        <a href="#main-content" mix={[skipLinkStyle, focusRingStyle]}>
          Skip to main content
        </a>
        <div mix={layoutStyle}>
          <aside mix={sidebarStyle}>
            <Logo name="Remix" />
            <nav aria-label="Primary" mix={navStyle}>
              <ul mix={navListStyle}>
                <li>
                  <a
                    href={routes.app.dashboard.index.href({
                      organizationId: organization.id,
                    })}
                    aria-current={current === "dashboard" ? "page" : undefined}
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    <NavIcon>
                      <rect x="3" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="14" width="7" height="7" rx="1" />
                      <rect x="3" y="14" width="7" height="7" rx="1" />
                    </NavIcon>
                    Dashboard
                  </a>
                </li>
                <li>
                  <a
                    href={routes.app.clients.index.href({
                      organizationId: organization.id,
                    })}
                    aria-current={current === "clients" ? "page" : undefined}
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    <NavIcon>
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </NavIcon>
                    Clients
                  </a>
                </li>
                <li>
                  <a
                    href={routes.app.settings.profile.index.href({
                      organizationId: organization.id,
                    })}
                    aria-current={current === "settings" ? "page" : undefined}
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    <NavIcon>
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </NavIcon>
                    Settings
                  </a>
                </li>
                <li>
                  <a
                    href={routes.app.organizations.index.href()}
                    aria-current={
                      current === "organizations" ? "page" : undefined
                    }
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    <NavIcon>
                      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                      <path d="M10 6h4M10 10h4M10 14h4M10 18h4" />
                    </NavIcon>
                    Organizations
                  </a>
                </li>
              </ul>
            </nav>
            <div mix={footerStyle}>
              <OrganizationSwitcher
                action={routes.app.organizations.switch.href()}
                createAction={routes.app.organizations.new.action.href()}
                createOrganizationDrawer={createOrganizationDrawer}
                csrfToken={csrfToken}
                organizationId={organization.id}
                organizations={organizations.map(({ id, name }) => ({
                  id,
                  name,
                }))}
              />
              <SignOutForm csrfToken={csrfToken} />
            </div>
          </aside>
          <main mix={contentStyle}>
            <div mix={panelStyle}>
              <header mix={headerStyle}>
                <h1 id="main-content" tabIndex={-1} mix={headingStyle}>
                  {heading}
                </h1>
                {intro ? <p mix={introStyle}>{intro}</p> : null}
              </header>
              {children}
            </div>
          </main>
        </div>
      </Document>
    );
  };
}
