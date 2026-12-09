export interface RoleplayField {
  id: string;
  labelAr: string;
  labelEn: string;
  hint: string;
}

export const ROLEPLAY_FIELDS: RoleplayField[] = [
  { id: 'medicine', labelAr: 'الطب', labelEn: 'Medicine', hint: 'patient consultation, pharmacy, hospital handover' },
  { id: 'engineering', labelAr: 'الهندسة', labelEn: 'Engineering', hint: 'site meeting, design review, supplier call' },
  { id: 'hr', labelAr: 'الموارد البشرية', labelEn: 'Human Resources', hint: 'interview, performance review, onboarding' },
  { id: 'accounting', labelAr: 'المحاسبة', labelEn: 'Accounting', hint: 'month-end close, audit questions, client billing' },
  { id: 'business', labelAr: 'الأعمال', labelEn: 'Business', hint: 'sales call, negotiation, team update' },
  { id: 'customer_service', labelAr: 'خدمة العملاء', labelEn: 'Customer Service', hint: 'complaint, refund, technical support' },
  { id: 'travel', labelAr: 'السفر', labelEn: 'Travel', hint: 'airport, hotel check-in, asking directions' },
  { id: 'academic', labelAr: 'الدراسة', labelEn: 'Academic', hint: 'seminar discussion, supervisor meeting' },
];

export function fieldLabel(fieldId: string): string {
  const match = ROLEPLAY_FIELDS.find((field) => field.id === fieldId);
  return match ? match.labelEn : fieldId;
}

export interface RoleplayTurnPayload {
  reply: string;
  translation_ar: string;
  correction_ar?: string | null;
  correction_en?: string | null;
  suggestion_ar: string;
}

export interface RoleplayScenarioPayload {
  scenario_ar: string;
  scenario_en: string;
  ai_role_ar: string;
  ai_role_en: string;
  user_role_ar: string;
  user_role_en: string;
  opening_en: string;
}
