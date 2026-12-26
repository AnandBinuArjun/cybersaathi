from urllib.parse import parse_qs, urlparse

from app.engines.url_checker import analyze_url_structure
from app.schemas.analysis import LanguageCode, QrDetails


def analyze_qr_payload(payload: str, language: LanguageCode) -> tuple[QrDetails, list[dict]]:
    """Parse a decoded QR code payload safely without executing or opening it."""
    trimmed = payload.strip()
    lower = trimmed.lower()
    findings: list[dict] = []

    if lower.startswith("upi://pay"):
        parsed = urlparse(trimmed)
        params = parse_qs(parsed.query)
        pa = params.get("pa", [""])[0]
        pn = params.get("pn", [""])[0]
        am = params.get("am", [""])[0]
        tn = params.get("tn", [""])[0]
        mode = params.get("mode", [""])[0]

        findings.append({
            "type": "UPI_PAYMENT_QR",
            "severity": "medium",
            "en": "This QR code initiates a UPI payment request. Scanning a QR code is only for paying money, never for receiving money.",
            "ml": "ഇതൊരു UPI പെയ്മെന്റ് QR കോഡാണ്. പണം അയക്കാൻ മാത്രമേ QR കോഡ് സ്കാൻ ചെയ്യാവൂ; പണം ലഭിക്കാൻ ഒരിക്കലും QR കോഡ് സ്കാൻ ചെയ്യരുത്.",
        })
        if am:
            findings.append({
                "type": "PREFILLED_PAYMENT_AMOUNT",
                "severity": "high",
                "en": f"The QR code has a pre-filled payment amount ({am}). Verify the recipient before approving.",
                "ml": f"ഈ QR കോഡിൽ തുക ({am}) മുൻകൂട്ടി രേഖപ്പെടുത്തിയിട്ടുണ്ട്. പണം അയക്കുന്നതിന് മുമ്പ് സ്വീകർത്താവിനെ ഉറപ്പുവരുത്തുക.",
            })

        details = QrDetails(
            payload_type="UPI_PAYMENT",
            preview_summary=(
                f"UPI Payment to {pn or 'Unknown'} ({pa or 'No VPA'})"
                if language == "en"
                else f"{pn or 'അജ്ഞാതൻ'} ({pa or 'VPA ഇല്ല'}) എന്നയാളിലേക്ക് UPI പെയ്മെന്റ്"
            ),
            parsed_fields={
                "payee_vpa": pa,
                "payee_name": pn,
                "amount": am or None,
                "note": tn or None,
                "mode": mode or None,
            },
            action_explanation=(
                "Opening this in a payment app will prompt you to send money to the listed UPI ID."
                if language == "en"
                else "ഇത് പെയ്മെന്റ് ആപ്പിൽ തുറന്നാൽ, നൽകിയിട്ടുള്ള UPI ഐഡിയിലേക്ക് പണം അയക്കാൻ ആവശ്യപ്പെടും."
            ),
        )
        return details, findings

    if lower.startswith(("http://", "https://")) or (
        " " not in trimmed and "." in trimmed and not lower.startswith(("wifi:", "begin:vcard", "tel:", "smsto:", "mailto:"))
    ):
        url_details, url_findings = analyze_url_structure(trimmed)
        details = QrDetails(
            payload_type="URL",
            preview_summary=url_details.normalized_url,
            parsed_fields={
                "hostname": url_details.hostname,
                "scheme": url_details.scheme,
                "is_shortener": url_details.is_shortener,
            },
            action_explanation=(
                "Proceeding would open this website in your browser. Verify the domain before entering any information."
                if language == "en"
                else "തുടർന്നാൽ ഈ വെബ്സൈറ്റ് നിങ്ങളുടെ ബ്രൗസറിൽ തുറക്കും. വിവരങ്ങൾ നൽകുന്നതിന് മുമ്പ് വിലാസം ഉറപ്പുവരുത്തുക."
            ),
        )
        return details, url_findings

    if lower.startswith("wifi:"):
        # Format: WIFI:T:WPA;S:MyNetwork;P:password;;
        fields: dict[str, str] = {}
        body = trimmed[5:]
        for part in body.split(";"):
            if ":" in part:
                k, v = part.split(":", 1)
                fields[k.upper()] = v
        ssid = fields.get("S", "Unknown")
        sec = fields.get("T", "Unknown")
        has_password = bool(fields.get("P"))
        details = QrDetails(
            payload_type="WIFI",
            preview_summary=f"Wi-Fi Network: {ssid} ({sec})",
            parsed_fields={"ssid": ssid, "security": sec, "password_present": has_password},
            action_explanation=(
                "Proceeding would ask your device to join this Wi-Fi network. Only join trusted networks."
                if language == "en"
                else "തുടർന്നാൽ നിങ്ങളുടെ ഫോൺ ഈ Wi-Fi നെറ്റ്‌വർക്കിലേക്ക് കണക്ട് ചെയ്യാൻ ആവശ്യപ്പെടും. വിശ്വസനീയമായ നെറ്റ്‌വർക്കുകളിൽ മാത്രം ചേരുക."
            ),
        )
        return details, findings

    if lower.startswith("begin:vcard"):
        details = QrDetails(
            payload_type="CONTACT",
            preview_summary="Contact Card (vCard)" if language == "en" else "കോൺടാക്റ്റ് കാർഡ് (vCard)",
            parsed_fields={"raw_length": len(trimmed)},
            action_explanation=(
                "Proceeding would offer to save a contact to your address book."
                if language == "en"
                else "തുടർന്നാൽ ഈ കോൺടാക്റ്റ് നിങ്ങളുടെ ഫോണിൽ സേവ് ചെയ്യാൻ ആവശ്യപ്പെടും."
            ),
        )
        return details, findings

    if lower.startswith(("tel:", "smsto:", "sms:", "mailto:")):
        details = QrDetails(
            payload_type="PHONE_OR_SMS",
            preview_summary=trimmed,
            parsed_fields={"uri": trimmed},
            action_explanation=(
                "Proceeding would open your phone, SMS, or email app with this recipient pre-filled."
                if language == "en"
                else "തുടർന്നാൽ ഈ നമ്പറിലേക്കോ ഇമെയിലിലേക്കോ വിളിക്കാനോ സന്ദേശം അയക്കാനോ ഉള്ള ആപ്പ് തുറക്കും."
            ),
        )
        return details, findings

    details = QrDetails(
        payload_type="TEXT",
        preview_summary=trimmed[:200],
        parsed_fields={"length": len(trimmed)},
        action_explanation=(
            "This QR code contains plain text only and does not trigger a web link or payment."
            if language == "en"
            else "ഈ QR കോഡിൽ സാധാരണ ടെക്സ്റ്റ് മാത്രമാണുള്ളത്; ഇത് വെബ്സൈറ്റോ പെയ്മെന്റോ തുറക്കില്ല."
        ),
    )
    return details, findings
