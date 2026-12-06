import { clientEntry, css, type Handle } from "remix/component";

import { Select } from "../../../ui/public/select.tsx";
import { focusRingStyle } from "../../../ui/public/styles.ts";
import { media, theme } from "../../../ui/public/theme.ts";

export interface OrganizationSwitcherProps {
  action: string;
  csrfToken: string;
  organizationId: string;
  organizations: { id: string; name: string }[];
  roleLabel: string;
}

const triggerId = "active-organization";
const menuId = "active-organization-menu";
const labelId = "active-organization-label";

const switcherStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing["2"],
  padding: theme.spacing["3"],
  border: `${theme.border.width} solid ${theme.color["gray-500"]}`,
  borderRadius: theme.radius.md,
  [media.maxSm]: { padding: theme.spacing["2"] },
});

const labelStyle = css({
  fontSize: theme.font.size.xs,
  color: theme.color["gray-600"],
});

const roleStyle = css({
  margin: 0,
  fontSize: theme.font.size.xs,
  color: theme.color["gray-600"],
});

// Each option is a real submit button for its organization, so choosing one
// posts the switch form immediately. The active organization is selected but
// inert, which prevents a redundant switch to the current workspace.
export const OrganizationSwitcher = clientEntry(
  import.meta.url,
  function OrganizationSwitcher(handle: Handle<OrganizationSwitcherProps>) {
    return () => {
      let props = handle.props;
      let active =
        props.organizations.find((item) => item.id === props.organizationId) ??
        props.organizations[0];

      return (
        <form
          method="post"
          action={props.action}
          aria-label="Switch organization"
          mix={switcherStyle}
        >
          <input
            type="hidden"
            name="_csrf"
            value={props.csrfToken}
            autoComplete="off"
          />
          <span id={labelId} mix={labelStyle}>
            Organization
          </span>
          <Select.Context id={menuId} triggerId={triggerId}>
            <button
              aria-labelledby={`${labelId} ${triggerId}`}
              mix={[Select.trigger(), focusRingStyle]}
            >
              {active?.name}
            </button>
            <Select.Portal>
              <div mix={Select.popover()}>
                <div mix={Select.list()}>
                  {props.organizations.map((item) => {
                    let isActive = item.id === props.organizationId;
                    return (
                      <button
                        key={item.id}
                        type={isActive ? "button" : "submit"}
                        name={isActive ? undefined : "organizationId"}
                        value={isActive ? undefined : item.id}
                        aria-selected={isActive}
                        mix={[Select.item(), focusRingStyle]}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Select.Portal>
          </Select.Context>
          <p mix={roleStyle}>Your role: {props.roleLabel}</p>
        </form>
      );
    };
  },
);
