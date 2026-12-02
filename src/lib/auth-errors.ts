/** Turns an error from the sign-in service into a sentence a person can act on. */
export function friendlyAuthError(error: { code?: string; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password do not match. Check them, or use Forgot password.";
    case "email_not_confirmed":
      return "Confirm your email first. We sent you a link when you signed up.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead, or continue with Google.";
    case "weak_password":
      return "Choose a stronger password, at least 8 characters.";
    case "same_password":
      return "Choose a password different from your current one.";
    case "email_address_invalid":
    case "validation_failed":
      return "Enter a valid email address.";
    case "over_email_send_rate_limit":
      return "We have sent a lot of emails just now. Wait a little while and try again, or continue with Google.";
    case "over_request_rate_limit":
      return "Too many attempts. Wait a minute and try again.";
    case "signup_disabled":
    case "email_provider_disabled":
      return "Signing up with email is not available right now. Continue with Google instead.";
    default:
      return "We could not complete that. Please try again.";
  }
}

/** True when a sign-up reply is for an address that already has an account. */
export function isExistingAccount(user: { identities?: unknown[] | null } | null): boolean {
  // With email confirmation on, the service hides existing accounts by answering with a
  // user that has no sign-in methods.
  return Array.isArray(user?.identities) && user.identities.length === 0;
}
