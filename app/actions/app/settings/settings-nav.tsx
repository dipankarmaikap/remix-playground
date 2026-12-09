import type { Handle } from "remix/component";
import { css } from "remix/component";

import { hasPermission } from "../../../data/rbac.ts";
import { routes } from "../../../routes.ts";
import { focusRingStyle, media, theme } from "../../../ui/styles.ts";

const settingsNavStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing["2"],
  margin: 0,
  padding: 0,
  listStyle: "none",
  borderBlockEnd: `${theme.border.width} solid ${theme.color["gray-200"]}`,
});

const settingsNavLinkStyle = css({
  display: "inline-block",
  paddingBlock: theme.spacing["2"],
  paddingInline: theme.spacing["3"],
  color: theme.color["gray-900"],
  textDecoration: "none",
  borderRadius: `${theme.radius.md} ${theme.radius.md} 0 0`,
  borderBlockEnd: `2px solid transparent`,
  marginBlockEnd: "-1px",
  "&:hover": {
    background: `color-mix(in oklab, ${theme.color["gray-900"]} 6%, ${theme.color.white})`,
  },
  '&[aria-current="page"]': {
    fontWeight: theme.font.weight.semibold,
    borderBlockEndColor: theme.color["blue-600"],
    background: `color-mix(in oklab, ${theme.color["gray-500"]} 10%, ${theme.color.white})`,
  },
  [media.forcedColors]: {
    '&[aria-current="page"]': {
      color: "CanvasText",
      background: "Canvas",
      borderBlockEndColor: "Highlight",
    },
  },
});

interface SettingsNavProps {
  organizationId: string;
  role: string;
  current: "profile" | "security" | "organization" | "members";
}

export function SettingsNav(handle: Handle<SettingsNavProps>) {
  return () => {
    let { organizationId, role, current } = handle.props;
    let sections = [
      {
        id: "profile" as const,
        label: "Profile",
        href: routes.app.settings.profile.index.href({ organizationId }),
        show: true,
      },
      {
        id: "security" as const,
        label: "Security",
        href: routes.app.settings.security.sessions.index.href({
          organizationId,
        }),
        show: true,
      },
      {
        id: "organization" as const,
        label: "Organization",
        href: routes.app.settings.organization.profile.index.href({
          organizationId,
        }),
        show: hasPermission(role, "organization:update"),
      },
      {
        id: "members" as const,
        label: "Members",
        href: routes.app.settings.members.index.href({ organizationId }),
        show: true,
      },
    ].filter((section) => section.show);

    return (
      <nav aria-label="Settings">
        <ul mix={settingsNavStyle}>
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={section.href}
                aria-current={current === section.id ? "page" : undefined}
                mix={[settingsNavLinkStyle, focusRingStyle]}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  };
}
