// Invitation URLs are bearer credentials: anyone holding the token can accept
// the invite. Keep the route in access logs, but never the token segment.
const INVITATION_TOKEN_PATH = /(\/invitations\/)[^/?#\s"'<>]+/gi;

/**
 * Replaces the token in `/invitations/<token>` (and `/accept`) paths with
 * `[redacted]`, so stdout and proxy logs cannot be replayed as invitations.
 */
export function redactInvitationTokens(message: string): string {
  return message.replace(INVITATION_TOKEN_PATH, "$1[redacted]");
}
