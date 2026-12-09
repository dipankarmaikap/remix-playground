import type { Handle } from "remix/component";

import { avatar, initials, type AvatarOptions } from "./public/avatar.ts";

export interface AvatarProps {
  name: string;
  size?: AvatarOptions["size"];
}

/**
 * Initials avatar for a person: the `avatar()` mixin plus `initials(name)`,
 * decorative (`aria-hidden`) because callers render the name beside it.
 * Reach for the mixin directly when the avatar needs its own element,
 * text, or accessible label.
 *
 * @example
 * <Avatar name={member.name} size="sm" />
 */
export function Avatar(handle: Handle<AvatarProps>) {
  return () => {
    let { name, size } = handle.props;
    return (
      <span mix={avatar({ size })} aria-hidden="true">
        {initials(name)}
      </span>
    );
  };
}
