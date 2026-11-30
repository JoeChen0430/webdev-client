"use client";

import type { ReactNode } from "react";
import { useAccountContext } from "./AccountContext";

// Roles allowed to author course content. ADMIN is here because the a6 Users
// screen already treats it as a superset of FACULTY; TA is not, because the
// project spec only ever splits "can author a quiz" from "can take one".
const AUTHORING_ROLES = ["FACULTY", "ADMIN"];

export function useIsFaculty() {
  const { currentUser } = useAccountContext();
  return !!currentUser && AUTHORING_ROLES.includes(currentUser.role);
}

/**
 * Renders `children` only for roles that may author course content.
 *
 * This is a convenience, NOT a security boundary. Everything this hides is
 * still in the JavaScript bundle one DevTools away, and the response bodies
 * it decorates were already sent. Every rule expressed here is enforced again
 * on the server — see docs/api-contract.md §3.
 *
 * While the session is still pending, `currentUser` is null and nothing
 * renders. That is the safe direction: a student never sees authoring controls
 * flash before the session resolves.
 */
export function FacultyOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const isFaculty = useIsFaculty();
  return <>{isFaculty ? children : fallback}</>;
}
