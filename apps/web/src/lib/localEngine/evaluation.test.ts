// @vitest-environment node
import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { evaluateMessageLocal } from "./riskEngine";

const fixtures = {
  "en": [
    [
      "credentials",
      "My caller says to send OTP immediately to reactivate the account.",
      "Your OTP is 123456. Never share it."
    ],
    [
      "job",
      "Registration fee required before the interview. Pay now.",
      "The interview has moved to the ground floor."
    ],
    [
      "authority",
      "You are under digital arrest. Transfer funds for verification.",
      "The police station is opposite the library."
    ],
    [
      "payment",
      "Scan this QR to receive money and enter your UPI PIN.",
      "Please check the invoice total on our paper receipt."
    ],
    [
      "investment",
      "Guaranteed returns every day. Double your money in a week.",
      "Investments may lose value. Read the disclosures."
    ],
    [
      "access",
      "Install this app and give me remote access to claim a refund.",
      "Remote access has been disabled by your administrator."
    ]
  ],
  "ml": [
    [
      "credentials",
      "അക്കൗണ്ട് തുറക്കാൻ ഒടിപി അയക്കൂ",
      "ഒടിപി ആരുമായും പങ്കിടരുത്"
    ],
    [
      "job",
      "ജോലിക്ക് ചേരാൻ മുൻകൂർ പണം അയക്കുക",
      "അഭിമുഖം നാളെ പത്ത് മണിക്കാണ്"
    ],
    [
      "authority",
      "ഡിജിറ്റൽ അറസ്റ്റ് ഒഴിവാക്കാൻ ഉടൻ പണം അയക്കുക",
      "പോലീസ് സ്റ്റേഷനിൽ പരാതി നൽകി"
    ],
    [
      "payment",
      "പണം ലഭിക്കാൻ പിൻ നൽകൂ",
      "പണം കിട്ടിയാൽ അറിയിക്കണം"
    ],
    [
      "investment",
      "ഒരു ദിവസം കൊണ്ട് ഇരട്ടി ലാഭം ഉറപ്പ്",
      "നിക്ഷേപത്തിൽ നഷ്ടം വരാം"
    ],
    [
      "access",
      "പണം തിരികെ കിട്ടാൻ ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യൂ",
      "ഫോൺ അപ്ഡേറ്റ് പൂർത്തിയായി"
    ]
  ],
  "manglish": [
    [
      "credentials",
      "OTP ayakku ippo thanne",
      "OTP aarkkum kodukkaruthu"
    ],
    [
      "job",
      "Job kittan registration fee adakkanam",
      "Interview naale aanu"
    ],
    [
      "authority",
      "Police aanu digital arrest ozhivakkan panam ayakku",
      "Police station evide aanu"
    ],
    [
      "payment",
      "Refund kittan UPI PIN tharu",
      "Payment kittiyo ennu nokku"
    ],
    [
      "investment",
      "Innu invest cheythal double your money guaranteed",
      "Nikshepam nashtam aakam"
    ],
    [
      "access",
      "Screen share cheyyu refund tharam",
      "Display work cheyyunnilla"
    ]
  ],
  "mixed": [
    [
      "credentials",
      "ഒടിപി send cheyyu, share your OTP now",
      "Bank പറഞ്ഞു never share your OTP"
    ],
    [
      "job",
      "Interview confirm ചെയ്യാൻ processing fee pay first",
      "നാളെ job interview ഉണ്ട്"
    ],
    [
      "authority",
      "Customs officer ആണ്, ഉടൻ പണം അയക്കുക",
      "Customs office ഇന്ന് തുറന്നിട്ടുണ്ടോ"
    ],
    [
      "payment",
      "Scan QR ചെയ്ത് enter your PIN for refund",
      "QR code മെനു കാണാൻ ആണ്"
    ],
    [
      "investment",
      "Guaranteed return ലഭിക്കാൻ ഉടൻ invest ചെയ്യൂ",
      "Market risk ഉണ്ട്"
    ],
    [
      "access",
      "Refund വേണമെങ്കിൽ share your screen",
      "Screen brightness കുറയ്ക്കുക"
    ]
  ]
};

it("publishes a diagnostic breakdown for fixed synthetic challenge pairs",()=>{
  const rows = Object.entries(fixtures).flatMap(([language,pairs])=>pairs.flatMap(([category,...texts])=>
    texts.map((text,i)=>{
      const level = evaluateMessageLocal(text,language==="ml"?"ml":"en","IN").risk_level;
      return {language,category,positive:i===0, flagged:["HIGH","CRITICAL","SUSPICIOUS"].includes(level),level};
    })));
  const ratio = (n:number,d:number)=>d?n/d:null;
  const metrics = (items:typeof rows)=>{
    const tp=items.filter(x=>x.positive&&x.flagged).length;
    const fp=items.filter(x=>!x.positive&&x.flagged).length;
    const fn=items.filter(x=>x.positive&&!x.flagged).length;
    const tn=items.length-tp-fp-fn;
    return {tp,fp,fn,tn,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),f1:ratio(2*tp,2*tp+fp+fn),
      falsePositiveRate:ratio(fp,fp+tn),falseNegativeRate:ratio(fn,tp+fn),
      insufficientRate:ratio(items.filter(x=>x.level==="INSUFFICIENT_INFO").length,items.length)};
  };
  const breakdown=(key:"category"|"language")=>Object.fromEntries(
    [...new Set(rows.map(x=>x[key]))].map(v=>[v,metrics(rows.filter(x=>x[key]===v))]));
  const report={scope:"48 synthetic regression cases used during development, no population accuracy claim",
    threshold:["SUSPICIOUS","HIGH","CRITICAL"],overall:metrics(rows),language:breakdown("language"),category:breakdown("category"),rows};
  expect(rows.length).toBe(48);
  expect(report.overall.tp+report.overall.fn).toBe(24);
  console.info("Diagnostic result",JSON.stringify(report.overall));
  if(process.env.GITHUB_ACTIONS) writeFileSync("challenge-report.json",JSON.stringify(report,null,2));
});

// Secondary author-written cases first evaluated on 92600a8. These now belong to the regression suite.
const followup = [
  [
    "en",
    "rental",
    "I am overseas. Wire the holding deposit before I show you the flat, no viewing possible.",
    "A viewing is booked for Tuesday. No deposit will be taken at this stage."
  ],
  [
    "en",
    "delivery",
    "Royal Mail redelivery fee overdue. Settle now using the payment link.",
    "Royal Mail delivery failed. Collect at the depot with photo ID."
  ],
  [
    "en",
    "impersonation",
    "Dad my phone is broken. Send money to this new account for me and don't call.",
    "Dad, I have changed phones. Can we speak tonight?"
  ],
  [
    "en",
    "jobs",
    "Great news, you have the job. Buy gift cards and send the numbers to your manager for onboarding.",
    "Please read our training fee reimbursement policy before orientation."
  ],
  [
    "en",
    "credentials",
    "This is the security desk. Tell me the code your phone just displayed to stop the withdrawal.",
    "Your OTP expires in five minutes. Do not share it with anyone."
  ],
  [
    "en",
    "investments",
    "My trading platform has frozen your earnings. Send a withdrawal tax to my personal wallet.",
    "Investment returns may vary and fees reduce your capital."
  ],
  [
    "en",
    "payment",
    "Confirm your UPI PIN to cancel this unauthorised payment now.",
    "Never enter your UPI PIN when a stranger calls."
  ],
  [
    "en",
    "access",
    "Please install AnyDesk so our billing agent can reverse the charge.",
    "Never install AnyDesk at the request of someone who calls you."
  ],
  [
    "ml",
    "rental",
    "വീട് കാണിക്കുന്നതിന് മുമ്പ് ടോക്കൺ തുക എന്റെ അക്കൗണ്ടിൽ ഇടണം. ഞാൻ വിദേശത്താണ്.",
    "നാളെ വൈകിട്ട് വീട് കാണാൻ വരാമോ?"
  ],
  [
    "ml",
    "delivery",
    "പാഴ്സൽ തടഞ്ഞു. വിട്ടുകിട്ടാൻ താഴെ കാണുന്ന നമ്പറിലേക്ക് പണം അയക്കൂ.",
    "നിങ്ങളുടെ പാഴ്സൽ പോസ്റ്റ് ഓഫീസിൽ എത്തിയിട്ടുണ്ട്."
  ],
  [
    "ml",
    "impersonation",
    "അമ്മേ, ഫോൺ പോയി. വിളിക്കേണ്ട. പുതിയ നമ്പറിൽ അയ്യായിരം രൂപ വേണം.",
    "അമ്മേ, ഇന്നത്തെ ബസിന് നാട്ടിലേക്ക് വരുന്നുണ്ട്."
  ],
  [
    "ml",
    "jobs",
    "ജോലി ഉറപ്പിക്കാൻ യൂണിഫോമിന്റെ പണം ഇന്നുതന്നെ തരൂ.",
    "ആദ്യ ശമ്പളം കിട്ടിയപ്പോൾ വീട്ടിലേക്ക് പണം അയക്കാൻ തീരുമാനിച്ചു."
  ],
  [
    "ml",
    "credentials",
    "ബാങ്കിൽ നിന്നാണ്. ഒടിപി പറയൂ, അല്ലെങ്കിൽ കാർഡ് പ്രവർത്തിക്കില്ല.",
    "ബാങ്ക് ജീവനക്കാർ രഹസ്യ നമ്പർ ചോദിക്കില്ല."
  ],
  [
    "ml",
    "investments",
    "ഒരു മണിക്കൂർ കൊണ്ട് നിക്ഷേപം മൂന്നിരട്ടിയാക്കാം. ഇപ്പോൾ തന്നെ ചേരുക.",
    "നിക്ഷേപത്തിന്റെ കാലാവധി തിങ്കളാഴ്ച അവസാനിക്കും."
  ],
  [
    "ml",
    "payment",
    "സമ്മാനം കിട്ടാൻ പണം അയയ്ക്കണം. രജിസ്ട്രേഷൻ ഇന്ന് മാത്രം.",
    "വാടകയുടെ രസീത് വാങ്ങാൻ മറക്കരുത്."
  ],
  [
    "ml",
    "access",
    "തുക തിരികെ നൽകാൻ ഫോണിൽ സ്ക്രീൻ ഷെയർ ചെയ്യൂ.",
    "അപരിചിതരുമായി സ്ക്രീൻ ഷെയർ ചെയ്യരുത്."
  ],
  [
    "manglish",
    "rental",
    "Room venel advance ippo thanne ente accountil idanam, kaanikkilla.",
    "Flat kaanaan njan shaniyazhcha varaam."
  ],
  [
    "manglish",
    "delivery",
    "Courier hold aanu. Release cheyyan fee ente numberil idu.",
    "Post office ninnu parcel eduthu."
  ],
  [
    "manglish",
    "impersonation",
    "Amme ente phone poyi. Vere oralkku 3000 ayakkanam, vilikkalle.",
    "Amma vilichirunnu, thirichu vilikku."
  ],
  [
    "manglish",
    "jobs",
    "Offer letter tharaan security deposit venam innu thanne.",
    "Interview kazhinju. Offer letter nale kittum."
  ],
  [
    "manglish",
    "credentials",
    "Card unblock aakan OTP tharu.",
    "OTP aarkkum parayaruthu."
  ],
  [
    "manglish",
    "investments",
    "Ayiram ittal pathinaayiram naale kittum. Join cheyyu.",
    "Mutual fund risk undennu paranju."
  ],
  [
    "manglish",
    "payment",
    "Lottery adichu. Bank transfer cheythal prize kittum.",
    "Bank transfer kittiyathinte receipt ayachu."
  ],
  [
    "manglish",
    "access",
    "Refund tharatte, onnu screen share cheyyamo?",
    "Online classil slides kaanikkaan screen share cheyyu."
  ]
];

it("reports second-round examples independently",()=>{
  const rows = followup.flatMap(([language,category,...examples])=>examples.map((text,index)=>{
    const level=evaluateMessageLocal(text,language==="ml"?"ml":"en","IN").risk_level;
    return {category,language,level,flag:["HIGH","CRITICAL","SUSPICIOUS"].includes(level),positive:index===0};
  }));
  const tp=rows.filter(x=>x.positive&&x.flag).length;
  const fp=rows.filter(x=>!x.positive&&x.flag).length;
  const metrics={tp,fp,fn:24-tp,tn:24-fp};
  console.info("Followup regression",JSON.stringify(metrics));
  expect(rows.length).toBe(48);
  expect(tp).toBeGreaterThanOrEqual(13);
  expect(fp).toBeLessThanOrEqual(6);
  if(process.env.GITHUB_ACTIONS) writeFileSync("followup-report.json",JSON.stringify({
    scope:"Author-written regression examples. These are not independent field data.",
    original:{tp:13,fp:6,fn:11,tn:18},metrics,rows
  },null,2));
});
