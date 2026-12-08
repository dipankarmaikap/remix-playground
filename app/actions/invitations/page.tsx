import type { Handle } from "remix/component";
import { css } from "remix/component";

import { roleLabel } from "../../data/rbac.ts";
import { routes } from "../../routes.ts";
import {
  focusRingStyle,
  formStyle,
  linkStyle,
  messageStyle,
  textStyle,
  theme,
} from "../../ui/styles.ts";
import { button } from "../../ui/button.ts";
import { SignOutForm } from "../../ui/sign-out-form.tsx";
import { Shell } from "../shell.tsx";

export type InvitationState =
  "valid" | "signed-out" | "wrong-account" | "invalid";

export interface InvitationPageProps {
  state: InvitationState;
  organizationName?: string;
  inviterName?: string;
  email?: string;
  role?: string;
  csrfToken?: string;
  acceptAction?: string;
}

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing["3"],
  alignItems: "center",
});

export function InvitationPage(handle: Handle<InvitationPageProps>) {
  return () => {
    let {
      state,
      organizationName,
      inviterName,
      email,
      role,
      csrfToken,
      acceptAction,
    } = handle.props;

    if (state === "invalid") {
      return (
        <Shell
          title="Invitation — Remix Playground"
          heading="Invitation unavailable"
          intro="This invitation link is invalid, expired, or has already been used."
        >
          <p mix={textStyle}>
            Ask the organization owner to send a new invitation.
          </p>
        </Shell>
      );
    }

    if (state === "wrong-account") {
      return (
        <Shell
          title="Invitation — Remix Playground"
          heading="Wrong account"
          intro={`This invitation is for ${email ?? "another email address"}.`}
        >
          <p mix={textStyle}>
            Sign out and sign in with that address to accept.
          </p>
          {csrfToken ? <SignOutForm csrfToken={csrfToken} /> : null}
        </Shell>
      );
    }

    if (state === "signed-out") {
      return (
        <Shell
          title="Invitation — Remix Playground"
          heading="You're invited"
          intro={`${inviterName ?? "A member"} invited ${email ?? "you"} to join ${organizationName ?? "an organization"} as ${roleLabel(role ?? "member")}.`}
        >
          <p mix={textStyle}>
            Sign in or create an account with the invited email address, then
            come back to accept the invitation.
          </p>
          <nav aria-label="Account" mix={actionsStyle}>
            <a
              href={routes.login.index.href()}
              mix={[linkStyle, focusRingStyle]}
            >
              Sign in
            </a>
            <a
              href={routes.register.index.href()}
              mix={[linkStyle, focusRingStyle]}
            >
              Create account
            </a>
          </nav>
        </Shell>
      );
    }

    return (
      <Shell
        title="Invitation — Remix Playground"
        heading="Join an organization"
        intro={`${inviterName ?? "A member"} invited you to join ${organizationName ?? "an organization"} as ${roleLabel(role ?? "member")}.`}
      >
        <p role="status" mix={messageStyle} data-tone="notice">
          Accepting adds you to the organization immediately.
        </p>
        <form method="post" action={acceptAction} mix={formStyle}>
          <input
            type="hidden"
            name="_csrf"
            value={csrfToken ?? ""}
            autoComplete="off"
          />
          <button type="submit" mix={button()}>
            Accept invitation
          </button>
        </form>
      </Shell>
    );
  };
}
