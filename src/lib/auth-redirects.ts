/** Use the host where the staff member opened the app, including local development.
 * The auth service must allow this origin or it falls back to its configured Site URL.
 */
export function authRedirects(origin: string) {
  return {
    confirmation: new URL("/auth", origin).href,
    recovery: new URL("/reset-password", origin).href,
  };
}