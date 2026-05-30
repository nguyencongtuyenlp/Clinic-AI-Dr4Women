// Server component: runs the patient query (RLS-gated), then hands the
// rows to the client table which manages search + the slide-over drawer.
// SECURITY: national_id_number (CCCD) is NOT selected (D-identity gate).

import { getSupabaseServer } from "../../../lib/supabase-server";
import PatientsTable, { type PatientRow } from "./PatientsTable";

// IMPORTANT: keep `national_id_number` out of this list (D-identity gate).
const SAFE_COLUMNS =
  "clinic_patient_id, patient_code, full_name, date_of_birth, phone_primary, created_at";

export default async function PatientsList({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const supabase = await getSupabaseServer();

  let query = supabase
    .from("patient")
    .select(SAFE_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(50);

  const term = q.trim();
  if (term) {
    // OR over patient_code + full_name + phone_primary. PostgREST takes
    // a comma-joined ``or=`` filter; Supabase escapes the literal.
    query = query.or(
      `patient_code.ilike.%${term}%,` +
        `full_name.ilike.%${term}%,` +
        `phone_primary.ilike.%${term}%`,
    );
  }

  const { data, error } = await query;
  const rows = (data as PatientRow[] | null) ?? [];

  return (
    <PatientsTable rows={rows} q={q} error={error?.message ?? null} />
  );
}
