import type { Prescription } from "@/types";

export const MOCK_PRESCRIPTIONS: Prescription[] = [
    {
        id: "RX-001",
        patient_id: "P-2026-0001",
        patient_name: "Marie Jean-Baptiste",
        encounter_id: "ENC-001",
        prescriber_id: "DR-001",
        prescriber_name: "Dr. Philippe Durand",
        date: "2026-01-30",
        status: "dispensed",
        items: [
            {
                id: "RXI-001",
                medication_id: "MED-001",
                medication_name: "Contraceptif Oral Combiné",
                dosage: "1 comprimé",
                frequency: "1x par jour",
                duration: "28 jours",
                quantity: 28,
                instructions: "Prendre à la même heure chaque jour"
            }
        ],
        notes: "Renouvellement de prescription",
        created_at: "2026-01-30T08:40:00Z"
    },
    {
        id: "RX-002",
        patient_id: "P-2026-0004",
        patient_name: "Paul Antoine",
        encounter_id: "ENC-002",
        prescriber_id: "DR-001",
        prescriber_name: "Dr. Philippe Durand",
        date: "2026-01-30",
        status: "pending",
        items: [
            {
                id: "RXI-002",
                medication_id: "MED-005",
                medication_name: "Amlodipine",
                dosage: "5mg",
                frequency: "1x par jour",
                duration: "30 jours",
                quantity: 30,
                instructions: "Prendre le matin"
            },
            {
                id: "RXI-003",
                medication_id: "MED-010",
                medication_name: "Aspirine",
                dosage: "100mg",
                frequency: "1x par jour",
                duration: "30 jours",
                quantity: 30,
                instructions: "Prendre après le repas"
            }
        ],
        notes: "Traitement initial hypertension",
        created_at: "2026-01-30T09:20:00Z"
    },
    {
        id: "RX-003",
        patient_id: "P-2026-0003",
        patient_name: "Esther Louissaint",
        encounter_id: "ENC-003",
        prescriber_id: "DR-002",
        prescriber_name: "Dr. Marie Claire",
        date: "2026-01-30",
        status: "pending",
        items: [
            {
                id: "RXI-004",
                medication_id: "MED-003",
                medication_name: "Metformine",
                dosage: "850mg",
                frequency: "2x par jour",
                duration: "30 jours",
                quantity: 60,
                instructions: "Prendre pendant les repas"
            },
            {
                id: "RXI-005",
                medication_id: "MED-015",
                medication_name: "Glibenclamide",
                dosage: "5mg",
                frequency: "1x par jour",
                duration: "30 jours",
                quantity: 30,
                instructions: "Prendre le matin avant le petit-déjeuner"
            }
        ],
        notes: "Ajustement traitement diabète - augmentation dose Metformine",
        created_at: "2026-01-30T09:35:00Z"
    },
    {
        id: "RX-004",
        patient_id: "P-2026-0007",
        patient_name: "Carole Beauvoir",
        encounter_id: null,
        prescriber_id: "DR-001",
        prescriber_name: "Dr. Philippe Durand",
        date: "2026-01-29",
        status: "dispensed",
        items: [
            {
                id: "RXI-006",
                medication_id: "MED-020",
                medication_name: "Paracétamol",
                dosage: "1000mg",
                frequency: "3x par jour",
                duration: "5 jours",
                quantity: 15,
                instructions: "Prendre en cas de douleur, maximum 4g par jour"
            },
            {
                id: "RXI-007",
                medication_id: "MED-025",
                medication_name: "Sumatriptan",
                dosage: "50mg",
                frequency: "PRN",
                duration: "10 jours",
                quantity: 6,
                instructions: "Prendre au début de la migraine"
            }
        ],
        notes: "Traitement céphalées migraineuses",
        created_at: "2026-01-29T14:00:00Z"
    }
];

export function getPrescriptionsByPatient(patientId: string): Prescription[] {
    return MOCK_PRESCRIPTIONS.filter(rx => rx.patient_id === patientId);
}

export function getPendingPrescriptions(): Prescription[] {
    return MOCK_PRESCRIPTIONS.filter(rx => rx.status === "pending");
}

export function getPrescriptionById(id: string): Prescription | undefined {
    return MOCK_PRESCRIPTIONS.find(rx => rx.id === id);
}
