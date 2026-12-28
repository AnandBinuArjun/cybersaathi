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
