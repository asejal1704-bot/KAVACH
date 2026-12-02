
from pydantic import BaseModel, HttpUrl, Field


class ScanRequest(BaseModel):
    url: HttpUrl


class ReportRequest(BaseModel):
    url: HttpUrl
    reason: str = Field(min_length=5, max_length=1000)
