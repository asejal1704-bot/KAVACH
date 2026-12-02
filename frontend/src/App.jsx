
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadHistory() {
    try {
      const response = await fetch(`${API}/api/history`);
      if (!response.ok) throw new Error("History load nahi hui");
      setHistory(await response.json());
    } catch (err) {
      setError("Backend connection nahi ho pa raha.");
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function scanUrl(e) {
    e.preventDefault();

    setError("");
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch(`${API}/api/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Scan failed");
      }

      setResult(data);
      setUrl("");
      await loadHistory();

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function reportUrl() {
    if (!result) return;

    const reason = window.prompt("Report ka reason likho:");

    if (!reason || reason.trim().length < 5) {
      alert("Please kam se kam 5 characters ka reason likho.");
      return;
    }

    try {
      const response = await fetch(`${API}/api/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: result.url,
          reason: reason.trim()
        })
      });

      if (!response.ok) throw new Error("Report submit nahi hui");

      alert("Report successfully submit ho gayi!");
    } catch (err) {
      setError(err.message);
    }
  }

  const riskClass = result?.risk_level?.toLowerCase().replaceAll(" ", "-");

  return (
    <div className="app">
      <header className="navbar">
        <div className="brand">
          <span className="brand-icon">🛡️</span>
          <span>KAVACH</span>
        </div>
        <span className="nav-tag">WEB SECURITY SYSTEM</span>
      </header>

      <main className="container">
        <section className="hero">
          <div className="hero-label">YOUR DIGITAL SAFETY PARTNER</div>
          <h1>Stay Safe.<br /><span>Stay Protected.</span></h1>
          <p>
            Detect suspicious links before they become a threat.
            Scan any URL and understand its potential risk.
          </p>
        </section>

        <section className="scan-card">
          <div className="section-heading">
            <span className="heading-icon">🔍</span>
            <div>
              <h2>Scan a Website</h2>
              <p>Enter a URL to analyse its security risk.</p>
            </div>
          </div>

          <form onSubmit={scanUrl} className="scan-form">
            <input
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
            <button type="submit" disabled={loading}>
              {loading ? "Scanning..." : "Scan URL →"}
            </button>
          </form>

          {error && <p className="error">{error}</p>}
        </section>

        {result && (
          <section className="result-card">
            <h2>Scan Results</h2>
            <p className="scanned-url">{result.url}</p>

            <div className={`risk-box ${riskClass}`}>
              <span>Risk Score</span>
              <strong>{result.risk_score}/100</strong>
              <h3>{result.risk_level}</h3>
            </div>

            <h3>Analysis Details</h3>
            <ul>
              {result.reasons.map((reason, index) => (
                <li key={index}>{reason}</li>
              ))}
            </ul>

            <p className="disclaimer">
              This is a basic rule-based assessment, not a guarantee
              that a website is safe or fraudulent.
            </p>

            <button className="report-btn" onClick={reportUrl}>
              Report this URL
            </button>
          </section>
        )}

        <section className="history-section">
          <div className="history-heading">
            <div>
              <h2>Recent Scan History</h2>
              <p>Your previously analysed URLs.</p>
            </div>
            <span className="count">{history.length} Scans</span>
          </div>

          {history.length === 0 ? (
            <div className="empty-state">
              <span>📋</span>
              <p>No scans yet. Start by checking a URL above.</p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item) => (
                <div className="history-item" key={item.scan_id}>
                  <div className="history-info">
                    <strong>{item.domain}</strong>
                    <span>{item.url}</span>
                  </div>
                  <div className="history-risk">
                    <strong>{item.risk_score}/100</strong>
                    <span>{item.risk_level}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer>
          <strong>🛡️ KAVACH</strong>
          <p>Making the digital world safer, one link at a time.</p>
          <small>Educational prototype · Rule-based URL assessment</small>
        </footer>
      </main>
    </div>
  );
}
