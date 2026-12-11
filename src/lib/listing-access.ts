import type { User } from "@supabase/supabase-js";
import { isAdminUser } from "@/lib/admin-auth";

/**
 * Shared permission check for the single listing editor (/submit/[id]).
 *
 * A listing can exist as a `submissions` row (draft / pending / approved
 * user submission — approved rows share their id with the live `apps`
 * row), as a live `apps` row only (claimed legacy apps, admin-created
 * apps), or as both. Editing is allowed when the signed-in user owns
 * either row, or is an admin.
 */
export interface ListingAccess {
  isAdmin: boolean;
  ownsSubmission: boolean;
  ownsApp: boolean;
  canEdit: boolean;
}

type RowLike = Record<string, unknown> | null | undefined;

function ownsRowByUserId(row: RowLike, userId: string): boolean {
  return Boolean(row && row.user_id && String(row.user_id) === userId);
}

export function getListingAccess(
  user: User,
  submission: RowLike,
  app: RowLike,
): ListingAccess {
  const isAdmin = isAdminUser(user);
  const ownsSubmission =
    ownsRowByUserId(submission, user.id) ||
    Boolean(user.email && submission?.email && String(submission.email) === user.email);
  const ownsApp = ownsRowByUserId(app, user.id);
  return {
    isAdmin,
    ownsSubmission,
    ownsApp,
    canEdit: isAdmin || ownsSubmission || ownsApp,
  };
}

/** A listing is "live" once it has a published `apps` row / approved submission. */
export function isLiveListing(submission: RowLike, app: RowLike): boolean {
  return Boolean(app) || String(submission?.status || "") === "approved";
}
