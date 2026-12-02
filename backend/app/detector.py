from urllib.parse import urlparse
import ipaddress

SUSPICIOUS_WORDS = [
    "verify", "login", "update", "free", "urgent",
    "claim", "bonus", "registration"
]


def analyse_url(url: str) -> dict:
    parsed = urlparse(url)
    host = parsed.hostname or ""

    reasons = []
    score = 0

    if len(url) > 100:
        score += 10
        reasons.append("URL unusually long hai.")

    if "@" in parsed.netloc:
        score += 20
        reasons.append("URL mein @ character hai.")

    if host.count(".") >= 4:
        score += 10
        reasons.append("Domain mein multiple subdomains hain.")

    if parsed.scheme != "https":
        score += 10
        reasons.append("HTTPS use nahi ho raha.")

    found = [
        word for word in SUSPICIOUS_WORDS
        if word in url.lower()
    ]

    if found:
        score += min(20, 5 * len(found))
        reasons.append(
            "Suspicious URL keywords: " + ", ".join(found)
        )

    try:
        ipaddress.ip_address(host)
        score += 20
        reasons.append(
            "Domain ke badle direct IP address use ho raha hai."
        )
    except ValueError:
        pass

    score = min(score, 100)

    if score <= 30:
        level = "Low Risk"
    elif score <= 60:
        level = "Needs Verification"
    else:
        level = "High Risk"

    if not reasons:
        reasons.append(
            "Basic checks mein major warning indicator nahi mila."
        )

    return {
        "domain": host,
        "risk_score": score,
        "risk_level": level,
        "status": "Rule-based assessment",
        "reasons": reasons
    }