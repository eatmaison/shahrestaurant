/** Optional, additive schema capability. This module never runs DDL. */
export const RESERVATION_SESSION_CAPABILITY_SQL = `SELECT EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema = current_schema() AND table_name = 'reservations' AND column_name = 'visitor_session_id'
) AS supported`;

/** The session ID must come from the server cookie, never a request-body field. */
export function reservationInsert(supportsSession: boolean, values: unknown[], visitorSessionId?: string) {
  if (values.length !== 10) throw new Error("Expected ten reservation values");
  const target = `INSERT INTO reservations (user_id, guest_name, email, phone, date, time, guests, occasion, note, status, site${supportsSession ? ", visitor_session_id" : ""})`;
  const valuesSql = `$1,$2,$3,$4,$5,$6,$7,$8,$9,'confirmed',$10${supportsSession ? ",$11" : ""}`;
  return {
    text: `${target} VALUES (${valuesSql}) RETURNING *`,
    // For a capacity-guarded INSERT ... SELECT ... WHERE, with the same session semantics.
    select: `${target} SELECT ${valuesSql}`,
    params: supportsSession ? [...values, values[0] == null ? visitorSessionId ?? null : null] : [...values],
  };
}
