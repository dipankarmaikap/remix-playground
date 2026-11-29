import type { Handle, RemixNode } from "remix/component";
import { css } from "remix/component";

import type { UserOrganization } from "../data/organizations.ts";
import { hasPermission, roleLabel } from "../data/rbac.ts";
import type { AuthIdentity } from "../data/identity.ts";
import type { Organization, User } from "../data/tables.ts";
import { routes } from "../routes.ts";
import { focusRingStyle, media, theme } from "../ui/styles.ts";
import { SignOutForm } from "../ui/sign-out-form.tsx";
import { Document } from "./document.tsx";
import { Logo } from "./ui/logo.tsx";

export interface AppShellProps {
  children?: RemixNode;
  csrfToken: string;
  current: "dashboard" | "settings" | "organizations" | "members";
  heading: string;
  intro?: string;
  title?: string;
  user: User;
  organization: Organization;
  role: string;
  organizations: UserOrganization[];
  canManageMembers: boolean;
}

/** Shared shell values derived from the request identity. */
export function shellProps(identity: AuthIdentity, csrfToken: string) {
  return {
    csrfToken,
    user: identity,
    organization: identity.organization,
    role: identity.role,
    organizations: identity.organizations,
    canManageMembers: hasPermission(identity.role, "members:read"),
  };
}

const layoutStyle = css({
  boxSizing: "border-box",
  minHeight: "100vh",
  "@supports (min-height: 100dvh)": { minHeight: "100dvh" },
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
  display: "block",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  color: theme.color["gray-900"],
  textDecoration: "none",
  borderRadius: theme.radius.md,
  borderInlineStart: `${theme.border.width} solid transparent`,
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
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

const switcherStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
  padding: theme.spacing["3"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  [media.maxSm]: { padding: theme.spacing["2"] },
});

const switcherLabelStyle = css({
  fontSize: theme.font.size.xs,
  color: theme.color["gray-600"],
});

const selectStyle = css({
  inlineSize: "100%",
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
});

const smallButtonStyle = css({
  minBlockSize: "2.75rem",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  font: "inherit",
  fontSize: theme.font.controlSize,
  color: theme.color["gray-900"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  cursor: "pointer",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
});

const roleStyle = css({
  margin: 0,
  fontSize: theme.font.size.xs,
  color: theme.color["gray-600"],
});

const contentStyle = css({
  gridArea: "main",
  inlineSize: "100%",
  minInlineSize: 0,
  maxInlineSize: "52rem",
  marginInline: "auto",
  paddingBlock: theme.spacing["12"],
  paddingInline: theme.spacing["8"],
  [media.maxSm]: {
    paddingBlock: theme.spacing["6"],
    paddingInline: theme.spacing["5"],
  },
});

const panelStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["6"],
  paddingBlock: theme.spacing["8"],
  paddingInline: theme.spacing["8"],
  background: theme.color.white,
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.lg,
  [media.maxSm]: {
    paddingBlock: theme.spacing["6"],
    paddingInline: theme.spacing["5"],
  },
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
});

const introStyle = css({
  margin: 0,
  color: theme.color["gray-600"],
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

export function AppShell(handle: Handle<AppShellProps>) {
  return () => {
    let {
      children,
      csrfToken,
      current,
      heading,
      intro,
      title,
      organization,
      role,
      organizations,
      canManageMembers,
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
                    href={routes.dashboard.href()}
                    aria-current={current === "dashboard" ? "page" : undefined}
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    Dashboard
                  </a>
                </li>
                <li>
                  <a
                    href={routes.organizations.index.href()}
                    aria-current={
                      current === "organizations" ? "page" : undefined
                    }
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    Organizations
                  </a>
                </li>
                {canManageMembers ? (
                  <li>
                    <a
                      href={routes.organizations.members.href({
                        organizationId: organization.id,
                      })}
                      aria-current={current === "members" ? "page" : undefined}
                      mix={[navLinkStyle, focusRingStyle]}
                    >
                      Members
                    </a>
                  </li>
                ) : null}
                <li>
                  <a
                    href={routes.settings.href()}
                    aria-current={current === "settings" ? "page" : undefined}
                    mix={[navLinkStyle, focusRingStyle]}
                  >
                    Settings
                  </a>
                </li>
              </ul>
            </nav>
            <div mix={footerStyle}>
              <form
                method="post"
                action={routes.organizations.switch.href({
                  organizationId: organization.id,
                })}
                aria-label="Switch organization"
                mix={switcherStyle}
              >
                <input
                  type="hidden"
                  name="_csrf"
                  value={csrfToken}
                  autoComplete="off"
                />
                <label for="active-organization" mix={switcherLabelStyle}>
                  Organization
                </label>
                <select
                  id="active-organization"
                  name="organizationId"
                  defaultValue={organization.id}
                  mix={[selectStyle, focusRingStyle]}
                >
                  {organizations.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <button type="submit" mix={[smallButtonStyle, focusRingStyle]}>
                  Switch
                </button>
                <p mix={roleStyle}>Your role: {roleLabel(role)}</p>
              </form>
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
