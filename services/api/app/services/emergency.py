from app.schemas.analysis import LanguageCode, OfficialResource, RegionCode

OFFICIAL_RESOURCES: dict[RegionCode, list[OfficialResource]] = {
    "IN": [
        OfficialResource(
            name="National Cyber Crime Helpline (India)",
            contact="1930",
            url="https://cybercrime.gov.in",
            region="IN",
        ),
        OfficialResource(
            name="National Cyber Crime Reporting Portal",
            contact="cybercrime.gov.in",
            url="https://cybercrime.gov.in",
            region="IN",
        ),
        OfficialResource(
            name="Chakshu / Sanchar Saathi (Suspected Fraud Communication)",
            contact="sancharsaathi.gov.in",
            url="https://sancharsaathi.gov.in",
            region="IN",
        ),
    ],
    "GB": [
        OfficialResource(
            name="Report Fraud (England, Wales, Northern Ireland)",
            contact="0300 123 2040 · Scotland: Police Scotland 101",
            url="https://www.reportfraud.police.uk",
            region="GB",
        ),
        OfficialResource(
            name="Report Fraud / Phishing (NCSC UK)",
            contact="report@phishing.gov.uk",
            url="https://www.ncsc.gov.uk/collection/phishing-scams",
            region="GB",
        ),
        OfficialResource(
            name="UK Emergency / Bank Fraud Stop Line",
            contact="159 (Stop Scams UK) / 999 in immediate danger",
            url="https://stopscamsuk.org.uk/159",
            region="GB",
        ),
    ],
    "AE": [
        OfficialResource(
            name="Dubai Police eCrime",
            contact="901 (Non-emergency) / 999 (Emergency)",
            url="https://www.ecrime.ae",
            region="AE",
        ),
        OfficialResource(
            name="Abu Dhabi Police Aman Service",
            contact="800 2626",
            url="https://www.adpolice.gov.ae",
            region="AE",
        ),
        OfficialResource(
            name="UAE Telecommunications & Digital Government (TDRA)",
            contact="800 12",
            url="https://tdra.gov.ae",
            region="AE",
        ),
    ],
}


def get_official_resources(region: RegionCode) -> list[OfficialResource]:
    return OFFICIAL_RESOURCES.get(region, OFFICIAL_RESOURCES["IN"])


EMERGENCY_CATEGORIES = [
    {
        "slug": "sent-money",
        "urgency": "CRITICAL",
        "title": {
            "en": "I sent money to a scammer",
            "ml": "ഞാൻ ഒരു തട്ടിപ്പുകാരന് പണം അയച്ചു",
        },
        "summary": {
            "en": "Act within minutes to freeze funds and report the transaction.",
            "ml": "പണം തിരിച്ചുപിടിക്കാൻ സാധ്യത കൂട്ടുന്നതിനായി ഉടൻ തന്നെ ബാങ്കിനെയും സൈബർ ഹെൽപ്പ്‌ലൈനിനെയും അറിയിക്കുക.",
        },
    },
    {
        "slug": "shared-otp",
        "urgency": "CRITICAL",
        "title": {
            "en": "I shared an OTP",
            "ml": "ഞാൻ ഒരു OTP പങ്കുവെച്ചു",
        },
        "summary": {
            "en": "Immediately contact your bank to block transactions and secure your account.",
            "ml": "ഉടൻ തന്നെ ബാങ്കുമായി ബന്ധപ്പെട്ട് ഇടപാടുകൾ തടയുകയും അക്കൗണ്ട് സുരക്ഷിതമാക്കുകയും ചെയ്യുക.",
        },
    },
    {
        "slug": "entered-password",
        "urgency": "HIGH",
        "title": {
            "en": "I entered my password on a suspicious website",
            "ml": "സംശയാസ്പദമായ വെബ്സൈറ്റിൽ ഞാൻ പാസ്‌വേഡ് നൽകി",
        },
        "summary": {
            "en": "Change your password immediately from the official app or website and enable MFA.",
            "ml": "ഔദ്യോഗിക ആപ്പ് വഴിയോ വെബ്സൈറ്റ് വഴിയോ ഉടൻ പാസ്‌വേഡ് മാറ്റുകയും MFA ഓൺ ചെയ്യുകയും ചെയ്യുക.",
        },
    },
    {
        "slug": "account-compromised",
        "urgency": "HIGH",
        "title": {
            "en": "My account was compromised",
            "ml": "എന്റെ അക്കൗണ്ട് ഹാക്ക് ചെയ്യപ്പെട്ടു",
        },
        "summary": {
            "en": "Revoke active sessions, reset credentials, and warn contacts not to trust messages from your account.",
            "ml": "എല്ലാ ആക്ടീവ് സെഷനുകളും ലോഗൗട്ട് ചെയ്യുക, പാസ്‌വേഡ് മാറ്റുക, സുഹൃത്തുക്കൾക്ക് മുന്നറിയിപ്പ് നൽകുക.",
        },
    },
    {
        "slug": "phone-stolen",
        "urgency": "CRITICAL",
        "title": {
            "en": "My phone was stolen",
            "ml": "എന്റെ ഫോൺ മോഷ്ടിക്കപ്പെട്ടു",
        },
        "summary": {
            "en": "Block your SIM, lock the device remotely, and freeze mobile banking/UPI access.",
            "ml": "സിം കാർഡ് ഉടൻ ബ്ലോക്ക് ചെയ്യുക, ഫോൺ റിമോട്ടായി ലോക്ക് ചെയ്യുക, ബാങ്കിംഗ്/UPI സേവനങ്ങൾ തടയുക.",
        },
    },
    {
        "slug": "blackmail-extortion",
        "urgency": "CRITICAL",
        "title": {
            "en": "Someone is blackmailing me",
            "ml": "ആരോ എന്നെ ബ്ലാക്ക്‌മെയിൽ ചെയ്യുന്നു",
        },
        "summary": {
            "en": "Do not pay or comply. Preserve screenshots and report immediately to cyber authorities.",
            "ml": "പണം നൽകരുത്. സ്ക്രീൻഷോട്ടുകൾ സൂക്ഷിച്ച് ഉടൻ സൈബർ പോലീസിൽ പരാതിപ്പെടുക.",
        },
    },
    {
        "slug": "impersonation",
        "urgency": "HIGH",
        "title": {
            "en": "Someone is impersonating me",
            "ml": "ആരോ എന്റെ പേരിൽ വ്യാജ അക്കൗണ്ട് ഉപയോഗിക്കുന്നു",
        },
        "summary": {
            "en": "Alert your contacts, report the fake profile on the platform, and file an official report.",
            "ml": "പരിചയക്കാരെ അറിയിക്കുക, പ്ലാറ്റ്‌ഫോമിൽ വ്യാജ പ്രൊഫൈൽ റിപ്പോർട്ട് ചെയ്യുക, പോലീസിൽ അറിയിക്കുക.",
        },
    },
    {
        "slug": "suspicious-app",
        "urgency": "HIGH",
        "title": {
            "en": "I installed a suspicious application",
            "ml": "ഞാൻ സംശയാസ്പദമായ ഒരു ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്തു",
        },
        "summary": {
            "en": "Disconnect from internet, uninstall the app, revoke device admin/accessibility permissions, and scan.",
            "ml": "ഇന്റർനെറ്റ് ഓഫ് ചെയ്യുക, ആപ്പ് അൺഇൻസ്റ്റാൾ ചെയ്യുക, അനാവശ്യ പെർമിഷനുകൾ നീക്കം ചെയ്യുക.",
        },
    },
    {
        "slug": "data-exposed",
        "urgency": "MODERATE",
        "title": {
            "en": "My personal information was exposed",
            "ml": "എന്റെ വ്യക്തിഗത വിവരങ്ങൾ ചോർന്നു",
        },
        "summary": {
            "en": "Monitor financial statements, enable alerts, and watch for targeted follow-up scams.",
            "ml": "ബാങ്ക് ഇടപാടുകൾ ശ്രദ്ധിക്കുക, അലർട്ടുകൾ ഓൺ ചെയ്യുക, തുടർന്നുള്ള തട്ടിപ്പ് കോളുകൾ സൂക്ഷിക്കുക.",
        },
    },
    {
        "slug": "threatening-message",
        "urgency": "HIGH",
        "title": {
            "en": "I received a threatening message",
            "ml": "എനിക്ക് ഭീഷണി സന്ദേശം ലഭിച്ചു",
        },
        "summary": {
            "en": "Do not panic or transfer money. Police and government agencies never demand payment over video/chat.",
            "ml": "പരിഭ്രാന്തരാകരുത്, പണം അയക്കരുത്. പോലീസോ സർക്കാരോ വീഡിയോ കോളിലൂടെ പണം ആവശ്യപ്പെടില്ല.",
        },
    },
    {
        "slug": "clicked-link",
        "urgency": "MODERATE",
        "title": {
            "en": "I clicked a suspicious link",
            "ml": "ഞാൻ സംശയാസ്പദമായ ഒരു ലിങ്കിൽ ക്ലിക്ക് ചെയ്തു",
        },
        "summary": {
            "en": "Close the page without entering details or downloading files. Check if anything was downloaded.",
            "ml": "വിവരങ്ങൾ നൽകാതെ പേജ് ഉടൻ അടയ്ക്കുക. എന്തെങ്കിലും ഫയൽ ഡൗൺലോഡ് ആയിട്ടുണ്ടോ എന്ന് പരിശോധിക്കുക.",
        },
    },
]


def get_emergency_categories(language: LanguageCode) -> list[dict]:
    return [
        {
            "slug": c["slug"],
            "urgency": c["urgency"],
            "title": c["title"][language],
            "summary": c["summary"][language],
        }
        for c in EMERGENCY_CATEGORIES
    ]


def get_emergency_guide(slug: str, region: RegionCode, language: LanguageCode) -> dict | None:
    cat = next((c for c in EMERGENCY_CATEGORIES if c["slug"] == slug), None)
    if not cat:
        return None

    sections_en = {
        "immediate_actions": [
            "Pause and stop all communication with the suspected scammer.",
            "If money or OTP was shared, call your bank's official fraud helpline immediately.",
            "Do not install any remote-support app (such as AnyDesk or TeamViewer) if asked.",
        ],
        "account_protection": [
            "Change passwords for your email, banking, and affected accounts from a clean device.",
            "Turn on two-factor authentication (2FA) using an authenticator app where possible.",
            "Log out of all active sessions and remove unknown linked devices.",
        ],
        "evidence_preservation": [
            "Take clear screenshots of messages, caller numbers, UPI IDs, and transaction receipts.",
            "Save the exact date, time, transaction reference number (UTR), and website URL.",
            "Do not delete chats until you have saved copies for official reporting.",
        ],
        "official_reporting": [
            "Report the incident using the verified official portal or helpline for your country below.",
            "File a formal complaint with your bank and obtain a complaint/reference number.",
        ],
        "follow_up": [
            "Monitor your bank statements and SMS alerts closely over the next 30 days.",
            "Be cautious of 'recovery agents' online who claim they can get your money back for a fee.",
        ],
        "prevention": [
            "Never share OTPs, PINs, or passwords — banks and police never ask for them.",
            "Verify urgent requests through the official app or a known phone number.",
        ],
    }

    sections_ml = {
        "immediate_actions": [
            "തട്ടിപ്പുകാരനുമായുള്ള എല്ലാ ആശയവിനിമയവും ഉടൻ നിർത്തുക.",
            "പണമോ OTP-യോ പങ്കുവെച്ചിട്ടുണ്ടെങ്കിൽ ഉടൻ തന്നെ ബാങ്കിന്റെ ഔദ്യോഗിക ഫ്രോഡ് ഹെൽപ്പ്‌ലൈനിൽ വിളിക്കുക.",
            "ആരെങ്കിലും ആവശ്യപ്പെട്ടാൽ AnyDesk, TeamViewer പോലുള്ള റിമോട്ട് ആപ്പുകൾ ഇൻസ്റ്റാൾ ചെയ്യരുത്.",
        ],
        "account_protection": [
            "സുരക്ഷിതമായ മറ്റൊരു ഉപകരണത്തിൽ നിന്ന് ഇമെയിൽ, ബാങ്ക് അക്കൗണ്ടുകളുടെ പാസ്‌വേഡുകൾ മാറ്റുക.",
            "ടു-ഫാക്ടർ ഓതന്റിക്കേഷൻ (2FA) ഓൺ ചെയ്യുക.",
            "അറിയാത്ത എല്ലാ ലോഗിൻ സെഷനുകളും ലോഗൗട്ട് ചെയ്യുക.",
        ],
        "evidence_preservation": [
            "സന്ദേശങ്ങൾ, ഫോൺ നമ്പറുകൾ, UPI ഐഡികൾ, പണമിടപാട് രസീതുകൾ എന്നിവയുടെ സ്ക്രീൻഷോട്ടുകൾ സൂക്ഷിക്കുക.",
            "തീയതി, സമയം, ട്രാൻസാക്ഷൻ നമ്പർ (UTR), വെബ്സൈറ്റ് ലിങ്ക് എന്നിവ കുറിച്ചുവെക്കുക.",
            "പരാതി നൽകുന്നത് വരെ ചാറ്റുകൾ ഡിലീറ്റ് ചെയ്യരുത്.",
        ],
        "official_reporting": [
            "താഴെ നൽകിയിട്ടുള്ള നിങ്ങളുടെ രാജ്യത്തെ ഔദ്യോഗിക സൈബർ പോലീസ് പോർട്ടലിലോ ഹെൽപ്പ്‌ലൈനിലോ റിപ്പോർട്ട് ചെയ്യുക.",
            "ബാങ്കിൽ ഔദ്യോഗികമായി പരാതി നൽകി റഫറൻസ് നമ്പർ വാങ്ങുക.",
        ],
        "follow_up": [
            "അടുത്ത 30 ദിവസത്തേക്ക് ബാങ്ക് സ്റ്റേറ്റ്‌മെന്റുകളും SMS അലർട്ടുകളും ശ്രദ്ധിക്കുക.",
            "പണം തിരിച്ചുപിടിച്ചു തരാമെന്ന് പറഞ്ഞ് പണം ചോദിക്കുന്ന വ്യാജ ഏജന്റുമാരെ സൂക്ഷിക്കുക.",
        ],
        "prevention": [
            "OTP, PIN, പാസ്‌വേഡ് എന്നിവ ഒരിക്കലും ആരുമായും പങ്കുവെക്കരുത്.",
            "അത്യാവശ്യ സന്ദേശങ്ങൾ ഔദ്യോഗിക ആപ്പ് വഴിയോ അറിയാവുന്ന നമ്പറിൽ വിളിച്ചോ ഉറപ്പുവരുത്തുക.",
        ],
    }

    return {
        "slug": cat["slug"],
        "urgency": cat["urgency"],
        "title": cat["title"][language],
        "summary": cat["summary"][language],
        "region": region,
        "language": language,
        "last_verified": "2026-12-22",
        "sections": sections_ml if language == "ml" else sections_en,
        "official_resources": [r.model_dump() for r in get_official_resources(region)],
    }
