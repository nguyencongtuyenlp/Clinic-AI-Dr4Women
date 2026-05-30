// Patient detail aggregate for the slide-over drawer.
//
//   GET /api/patients/:id
//     → { patient, medicalProfile, pregnancies, appointments, visits,
//         labs, prescriptions, services, cskh } as JSON.
//
// Reads go through the authenticated server client (the caller's session).
// SECURITY: national_id_number (CCCD) is never selected — D-identity gate.

import { NextResponse } from "next/server";
import { getSupabaseServer } from "../../../../lib/supabase-server";

const PATIENT_COLUMNS =
  "clinic_patient_id, patient_code, full_name, date_of_birth, phone_primary, " +
  "phone_secondary, is_active, created_at, updated_at, " +
  "location:clinic_location!location_id ( name )";

const APPOINTMENT_COLUMNS = `
  id, slot_start, slot_end, status, booking_channel, queue_number, assigned_station,
  doctor:staff!doctor_id ( full_name ),
  service:service_type!service_type_id ( name )
`;

const VISIT_COLUMNS = `
  visit_id, status, created_at, checked_in_at, finalized_at,
  service:service_type!service_type_id ( name ),
  doctor:staff!attending_doctor_id ( full_name ),
  clinical:clinical_record ( chief_complaint_at_visit )
`;

const LAB_COLUMNS =
  "lab_result_id, test_code, test_name, result_value, result_unit, " +
  "flag, triage_group, result_received_at";

const RX_COLUMNS =
  "id, drug_name_raw, dosage_instructions, quantity, quantity_note, " +
  "standardized_form, created_at";

const SERVICE_COLUMNS =
  "id, service_name_raw, status, result_text, performer_text, " +
  "ordered_at, started_at, finished_at";

const CSKH_COLUMNS =
  "id, category, step, status, description, action_data, result_text, " +
  "rating, source_created_at, deadline_at";

const MEDICAL_COLUMNS =
  "blood_type, allergies, chronic_diseases, current_medications, " +
  "surgical_history, notes";

const PREGNANCY_COLUMNS = `
  id, lmp_date, edd_date, gestational_age_at_registration, outcome,
  outcome_date, is_high_risk, high_risk_reason,
  doctor:staff!primary_doctor_id ( full_name )
`;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await getSupabaseServer();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const [
    patientRes,
    medicalRes,
    pregnancyRes,
    apptRes,
    visitRes,
    labRes,
    rxRes,
    serviceRes,
    cskhRes,
  ] = await Promise.all([
    supabase
      .from("patient")
      .select(PATIENT_COLUMNS)
      .eq("clinic_patient_id", id)
      .maybeSingle(),
    supabase
      .from("patient_medical_profile")
      .select(MEDICAL_COLUMNS)
      .eq("clinic_patient_id", id)
      .maybeSingle(),
    supabase
      .from("pregnancy")
      .select(PREGNANCY_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("appointment")
      .select(APPOINTMENT_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("slot_start", { ascending: false })
      .limit(20),
    supabase
      .from("visit")
      .select(VISIT_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("lab_result")
      .select(LAB_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("result_received_at", { ascending: false })
      .limit(30),
    supabase
      .from("prescription")
      .select(RX_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("service_log")
      .select(SERVICE_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("ordered_at", { ascending: false, nullsFirst: false })
      .limit(40),
    supabase
      .from("cskh_action")
      .select(CSKH_COLUMNS)
      .eq("clinic_patient_id", id)
      .order("source_created_at", { ascending: false, nullsFirst: false })
      .limit(40),
  ]);

  if (patientRes.error) {
    return NextResponse.json(
      { error: patientRes.error.message },
      { status: 500 },
    );
  }
  if (!patientRes.data) {
    return NextResponse.json(
      { error: "Không tìm thấy bệnh nhân." },
      { status: 404 },
    );
  }

  // ``clinical_record`` embeds may come back as an array (1:1 via unique FK)
  // — flatten so the client always sees an object | null.
  const visits = ((visitRes.data as Record<string, unknown>[] | null) ?? []).map(
    (v) => {
      const clinical = v.clinical;
      return {
        ...v,
        clinical: Array.isArray(clinical) ? (clinical[0] ?? null) : clinical,
      };
    },
  );

  return NextResponse.json({
    patient: patientRes.data,
    medicalProfile: medicalRes.data ?? null,
    pregnancies: pregnancyRes.data ?? [],
    appointments: apptRes.data ?? [],
    visits,
    labs: labRes.data ?? [],
    prescriptions: rxRes.data ?? [],
    services: serviceRes.data ?? [],
    cskh: cskhRes.data ?? [],
    // Surface any non-fatal sub-query errors so the UI can hint (e.g. an
    // RLS gap on a newer table) instead of silently showing empty tabs.
    warnings: [
      medicalRes.error,
      pregnancyRes.error,
      apptRes.error,
      visitRes.error,
      labRes.error,
      rxRes.error,
      serviceRes.error,
      cskhRes.error,
    ]
      .filter(Boolean)
      .map((e) => (e as { message: string }).message),
  });
}
