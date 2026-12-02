from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.database import create_tables, get_db, Scan, Report
from app.schemas import ScanRequest, ReportRequest
from app.detector import analyse_url

app = FastAPI(title="KAVACH API", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


@app.on_event("startup")
def startup():
    create_tables()


@app.get("/")
def home():
    return {"message": "KAVACH API is running"}


@app.post("/api/scan")
def scan_url(payload: ScanRequest, db: Session = Depends(get_db)):
    url = str(payload.url)
    result = analyse_url(url)

    row = Scan(
        submitted_url=url,
        domain=result["domain"],
        risk_score=result["risk_score"],
        risk_level=result["risk_level"],
        status=result["status"],
        reasons=" | ".join(result["reasons"])
    )

    db.add(row)
    db.commit()
    db.refresh(row)

    return {"scan_id": row.id, "url": url, **result}


@app.get("/api/history")
def history(db: Session = Depends(get_db)):
    rows = db.query(Scan).order_by(Scan.id.desc()).limit(100).all()

    return [{
        "scan_id": r.id,
        "url": r.submitted_url,
        "domain": r.domain,
        "scan_time": r.scan_time.isoformat() if r.scan_time else None,
        "risk_score": r.risk_score,
        "risk_level": r.risk_level,
        "status": r.status,
        "reasons": r.reasons.split(" | ")
    } for r in rows]


@app.post("/api/report")
def report_url(payload: ReportRequest, db: Session = Depends(get_db)):
    row = Report(
        submitted_url=str(payload.url),
        report_reason=payload.reason
    )

    db.add(row)
    db.commit()
    db.refresh(row)

    return {"message": "Report received", "report_id": row.id}


@app.get("/api/reports")
def reports(db: Session = Depends(get_db)):
    rows = db.query(Report).order_by(Report.id.desc()).limit(100).all()

    return [{
        "report_id": r.id,
        "url": r.submitted_url,
        "reason": r.report_reason,
        "review_status": r.review_status
    } for r in rows]
