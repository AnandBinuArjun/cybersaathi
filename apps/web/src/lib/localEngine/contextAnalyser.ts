export interface SentenceContext {
  text: string;
  isProtectiveAdvice: boolean;
  isInformationalOtp: boolean;
  isUserReport: boolean;
}

const PROTECTIVE_PATTERNS = [
  /\b(never|do\s+not|don't|avoid|refuse\s+to)\s+(share|send|give|disclose|tell|enter)\b.{0,35}\b(otp|pin|cvv|password|passcode|mpin|code)\b/i,
  /(ഒടിപി|otp|പിൻ|pin|പാസ്‌വേഡ്).{0,35}(പങ്കുവെക്കരുത്|അയക്കരുത്|പറയരുത്|നൽകരുത്|ഷെയർ ചെയ്യരുത്)/i,
  /\b(otp|pin|password)\s+aarkkum\s+(kodukkaruthu|parayaruthu|ayakkalle)\b/i,
];

const INFORMATIONAL_OTP_PATTERNS = [
  /\b(your|the)\s+(otp|verification\s+code|one[\s-]*time\s+password)\b.{0,40}\b(expires?\s+in|is\s+valid\s+for|is\s+\d{4,8})\b/i,
  /\bdo\s+not\s+share\s+it\s+with\s+anyone\b/i,
];

const USER_REPORTING_PATTERNS = [
  /\b(i\s+received|someone\s+sent\s+me|got\s+a\s+message|they\s+are\s+asking|was\s+asked\s+to\s+pay|asking\s+for\s+an?\s+advance)\b/i,
];

export function analyseSentenceContext(sentence: string): SentenceContext {
  return {
    text: sentence,
    isProtectiveAdvice: PROTECTIVE_PATTERNS.some((p) => p.test(sentence)),
    isInformationalOtp: INFORMATIONAL_OTP_PATTERNS.some((p) => p.test(sentence)),
    isUserReport: USER_REPORTING_PATTERNS.some((p) => p.test(sentence)),
  };
}
