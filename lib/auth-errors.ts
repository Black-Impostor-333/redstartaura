export function firebaseAuthCode(error: unknown) {
  if (error && typeof error === "object" && "code" in error && typeof (error as { code?: unknown }).code === "string") {
    return (error as { code: string }).code;
  }
  if (error instanceof Error) {
    const match = error.message.match(/auth\/[a-z0-9-]+/i);
    if (match) return match[0];
  }
  return "";
}

export function friendlyAuthError(error: unknown) {
  switch (firebaseAuthCode(error)) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Wrong email or password.";
    case "auth/email-already-in-use":
      return "An account already exists for this email.";
    case "auth/weak-password":
      return "Use a stronger password of at least 8 characters.";
    case "auth/invalid-email":
      return "Enter a valid email.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network problem. Check your connection and try again.";
    case "auth/popup-closed-by-user":
      return "The sign-in window was closed before it finished.";
    case "auth/unauthorized-domain":
      return "Google sign-in is not available on this domain yet. Add it under Firebase Authentication, Authorized domains.";
    default:
      return "Something went wrong. Please try again.";
  }
}
