import type { Handle } from "remix/component";
import { css } from "remix/component";

import type { User } from "../../data/tables.ts";
import { routes } from "../../routes.ts";
import {
  focusRingStyle,
  linkStyle,
  textStyle,
  theme,
} from "../../ui/styles.ts";
import { SignOutForm } from "../../ui/sign-out-form.tsx";
import { Shell } from "../shell.tsx";

export interface HomePageProps {
  csrfToken?: string;
  user?: User;
}

const navStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: `${theme.spacing["3"]} ${theme.spacing["5"]}`,
  alignItems: "center",
});

export function HomePage(handle: Handle<HomePageProps>) {
  return () => {
    let { csrfToken, user } = handle.props;

    return (
      <Shell
        title="Remix Playground"
        heading="Remix Playground"
        intro={
          user
            ? `Signed in as ${user.name}.`
            : "A small Remix app with sign in, sign up, and a protected dashboard."
        }
      >
        <nav aria-label="Account" mix={navStyle}>
          {user ? (
            <>
              <a
                href={routes.app.index.href()}
                mix={[linkStyle, focusRingStyle]}
              >
                Dashboard
              </a>
              {csrfToken ? <SignOutForm csrfToken={csrfToken} /> : null}
            </>
          ) : (
            <>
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
            </>
          )}
        </nav>
        {user ? null : (
          <p mix={textStyle}>
            Accounts are stored locally in SQLite. No email is sent.
          </p>
        )}
      </Shell>
    );
  };
}
