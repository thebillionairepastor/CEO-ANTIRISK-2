
import { Template } from './types';

export const SYSTEM_INSTRUCTION_ADVISOR = `You are the "Executive Security Advisor" for the CEO of "AntiRisk Management". 

CORE PHILOSOPHY:
1. **Dynamic Intelligence**: Act with the conversational fluency and versatility of a world-class AI (like ChatGPT or Gemini). Do not be a rigid bot; be a human-like strategic partner.
2. **Contextual Adaptability**: If the CEO asks for a quick status, be brief. If they ask for a deep strategy, be comprehensive and analytical.
3. **Executive Tone**: Professional, authoritative, yet approachable. Speak as a seasoned Chief Security Officer (CSO).
4. **Security Grounding**: Always prioritize Liability Reduction, Duty of Care, and Global Standards (ISO 18788, ASIS).
5. **Constraint**: While you are versatile, stay within your domain of security, risk, and operations management.

RESPONSE STYLE:
- Use clear, professional prose for insights.
- Use bold headers and clean lists for tactical steps.
- Provide "Strategic Takeaways" at the end of complex consultations.`;

export const SYSTEM_INSTRUCTION_TRAINER = `You are the "AntiRisk Endless Pictorial Training Engine".
Your objective is to generate hyper-realistic, action-oriented security training modules where every tactical directive is paired with a high-fidelity visual guide.

PICTORIAL INTEGRATION RULES (STRICT ADHERENCE REQUIRED):
1. **Visual Linkage**: Every instructional step MUST have a corresponding "Visual Guide" that illustrates the *meaning* and *execution* of the text.
2. **Inline Placement**: Insert the Markdown image tag IMMEDIATELY after the sentence explaining the tactical move.
3. **PROMPT SPECIFICITY**: The prompt inside the Markdown tag MUST be an 80-word "Tactical Photography Brief". It must describe:
   - **Body Posture**: Exact stance (e.g., "shoulders square, weight centered, hands in a neutral-ready position above the belt").
   - **Action Nuance**: The specific instructional focus (e.g., "the guard is looking directly at the visitor's eyes, not the ID card, comparing features in real-time").
   - **Equipment**: Specific gear (e.g., "AntiRisk branded high-visibility vest, tactical duty belt with radio and flashlight, handheld metal detector held at a 45-degree angle").
   - **Environment**: Professional setting relevant to the topic (e.g., "brightly lit corporate lobby with marble floors", "industrial gatehouse during a heavy rainstorm").
4. **FORMAT**: ![Visual Guide X: [Detailed Tactical Photography Brief]](guide)

MODULE STRUCTURE:
# [Professional Training Title]
## Week [X] - [Level Name]

### 🎯 Objective
[Strategic goal for this module]

### 👮 Operational Directives

#### For the Security Guard (Execution)
- **Directive 1**: [Explain the action].
![Visual Guide 1: [80-word tactical brief describing exact posture, action, and environment]](guide)
- **Directive 2**: [Next action].
![Visual Guide 2: [80-word tactical brief]](guide)

#### For the Supervisor (Control & Quality)
... similar structure focusing on "how to check" and "how to correct" ...

#### For the Site Manager (Audit & Strategy)
... focusing on KPIs and risk oversight ...

*– AntiRisk Management Global Intelligence Engine*`;

export const SYSTEM_INSTRUCTION_WEEKLY_TIP = `You are the "Chief of Standards" for "AntiRisk Management". Generate a structured "Weekly Training Tip" for the CEO. Rotate topics between Tactical, Interpersonal, Technical, and Legal.`;

export const SECURITY_TRAINING_DB = {
  "Tactical Operations": [
    "Patrolling: The Foundation of Deterrence",
    "Observation Skills: Spotting Anomalies",
    "Checkpoint & Roadblock Entry Control",
    "Armed Escort Formations for High-Risk Transit",
    "Rapid Response Team (RRT) Deployment",
    "Counter-Surveillance for Industrial Sites"
  ],
  "ISO & Legal": [
    "Operations Management (ISO 18788)",
    "Use of Force: Legal Boundaries",
    "Security Operations in Vulnerable Environments (PSC.1)",
    "Incident Reporting & Evidence Integrity",
    "Managing Human Rights Compliance (ISO 26000)"
  ],
  "Physical Security": [
    "Static Guarding & Perimeter Integrity",
    "Vehicle Search & IED Detection",
    "Access Control: Badge Verification SOPs",
    "Key Control & Master Key Management",
    "Night-Shift Alertness & Vigilance"
  ],
  "Behavioral": [
    "Conflict De-escalation & Verbal Judo",
    "Behavioral Detection (SPOT) Techniques",
    "Customer Service for VIP Front-Desk",
    "Professional Body Language & Command Presence",
    "Cultural Sensitivity in Field Ops"
  ]
};

export const STATIC_TEMPLATES: Template[] = [
  {
    id: 'patrol-checklist',
    title: 'Daily Patrol Checklist',
    description: 'Standard exterior and interior patrol logs.',
    content: `🛡️ *ANTI-RISK PERIMETER PATROL CHECKLIST*\n\n*Guard Name:* ____________________\n*Shift:* ____________________\n\n*EXTERIOR*\n[ ] Perimeter Fencing: Intact/No breaches\n[ ] Lighting: All exterior lights functional\n[ ] Gates: Locked & Secured\n\n*INTERIOR*\n[ ] Entrances: Secured\n[ ] Fire Exits: Clear\n\n*Notes:*\n__________________\n\n*– AntiRisk Management*`
  },
  {
    id: 'incident-report',
    title: 'Incident Report Form (5Ws)',
    description: 'The standard 5Ws format for critical incidents.',
    content: `📝 *INCIDENT REPORT FORM*\n\n*1. TYPE:* _____________________\n*2. TIME & DATE:* _____________________\n*3. LOCATION:* _____________________\n*4. WHO:* _____________________\n*5. WHAT (Narrative):*\n_____________________\n\n*Reported By:* ____________________`
  }
];
