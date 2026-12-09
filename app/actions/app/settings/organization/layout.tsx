import type { Handle } from "remix/component";

import { routes } from "../../../../routes.ts";
import {
  SettingsSectionLayout,
  SubNavIcon,
  type SettingsLayoutProps,
} from "../settings-section-layout.tsx";

export function OrganizationLayout(handle: Handle<SettingsLayoutProps>) {
  return () => {
    let { organizationId, current, children } = handle.props;

    return (
      <SettingsSectionLayout
        heading="Organization"
        ariaLabel="Organization"
        current={current}
        items={[
          {
            id: "profile",
            label: "Profile",
            href: routes.app.settings.organization.profile.index.href({
              organizationId,
            }),
            icon: (
              <SubNavIcon>
                <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
                <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
                <path d="M10 6h4M10 10h4M10 14h4M10 18h4" />
              </SubNavIcon>
            ),
          },
          {
            id: "preferences",
            label: "Preferences",
            href: routes.app.settings.organization.preferences.index.href({
              organizationId,
            }),
            icon: (
              <SubNavIcon>
                <line x1="21" x2="14" y1="4" y2="4" />
                <line x1="10" x2="3" y1="4" y2="4" />
                <line x1="21" x2="12" y1="12" y2="12" />
                <line x1="8" x2="3" y1="12" y2="12" />
                <line x1="21" x2="16" y1="20" y2="20" />
                <line x1="12" x2="3" y1="20" y2="20" />
                <line x1="14" x2="14" y1="2" y2="6" />
                <line x1="8" x2="8" y1="10" y2="14" />
                <line x1="16" x2="16" y1="18" y2="22" />
              </SubNavIcon>
            ),
          },
        ]}
      >
        {children}
      </SettingsSectionLayout>
    );
  };
}
