"use client"

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, BarChart3, MapPin, Sun, Activity, Gauge, RefreshCw, Loader2 } from "lucide-react"
import axios from "axios"

const FASTAPI = "http://localhost:8001"

export default function AllocationAnalytics() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [chartsReady, setChartsReady] = useState(false)
  const [activeTab, setActiveTab] = useState("map")
  const [gaugeCount, setGaugeCount] = useState(20)

  // Check if charts already exist
  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${FASTAPI}/api/resource/dashboard/plotly_sunburst.html`, { method: "HEAD" })
        if (res.ok) setChartsReady(true)
      } catch { /* charts not generated yet */ }
    }
    check()
  }, [])

  const runAndGenerate = async () => {
    setLoading(true)
    try {
      await axios.post(`${FASTAPI}/api/resource/allocate`)
      setChartsReady(true)
    } catch (e) {
      console.error("Allocation failed:", e)
    }
    setLoading(false)
  }

  const tabs = [
    { id: "map",      label: "Hospital Map",      icon: MapPin,    src: "allocation_map.html" },
    { id: "sunburst", label: "Allocation Sunburst", icon: Sun,      src: "plotly_sunburst.html" },
    { id: "priority", label: "Priority Distribution", icon: BarChart3, src: "plotly_priority_hist.html" },
    { id: "mews",     label: "MEWS Scores",        icon: Activity,  src: "plotly_mews_hist.html" },
    { id: "gauge",    label: "Hospital Gauges",     icon: Gauge,     src: null },
  ]

  const activeTabData = tabs.find(t => t.id === activeTab)

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)" }}>
      {/* Top Nav Bar */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 24px", borderBottom: "1px solid rgba(255,255,255,0.08)",
        background: "rgba(15, 23, 42, 0.9)", backdropFilter: "blur(12px)",
        position: "sticky", top: 0, zIndex: 50
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            onClick={() => navigate("/Hdashboard")}
            style={{
              display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px",
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "8px", color: "#94a3b8", cursor: "pointer", fontSize: "14px",
              transition: "all 0.2s"
            }}
            onMouseEnter={e => { e.target.style.background = "rgba(255,255,255,0.12)"; e.target.style.color = "#e2e8f0" }}
            onMouseLeave={e => { e.target.style.background = "rgba(255,255,255,0.06)"; e.target.style.color = "#94a3b8" }}
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
          <div>
            <h1 style={{ color: "#f1f5f9", fontSize: "20px", fontWeight: 700, margin: 0, letterSpacing: "-0.3px" }}>
              📊 Allocation Analytics
            </h1>
            <p style={{ color: "#64748b", fontSize: "12px", margin: 0 }}>
              Interactive Plotly visualizations from the resource optimizer
            </p>
          </div>
        </div>
        <button
          onClick={runAndGenerate}
          disabled={loading}
          style={{
            display: "flex", alignItems: "center", gap: "8px", padding: "10px 20px",
            background: loading ? "#334155" : "linear-gradient(135deg, #6366f1, #8b5cf6)",
            border: "none", borderRadius: "10px", color: "#fff", cursor: loading ? "wait" : "pointer",
            fontSize: "14px", fontWeight: 600, transition: "all 0.2s",
            boxShadow: loading ? "none" : "0 4px 14px rgba(99, 102, 241, 0.4)"
          }}
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          {loading ? "Running Optimizer…" : "Re-run Allocation"}
        </button>
      </div>

      {!chartsReady ? (
        /* No charts yet — prompt to run */
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          height: "calc(100vh - 72px)", gap: "24px"
        }}>
          <div style={{
            width: "80px", height: "80px", borderRadius: "20px",
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 8px 32px rgba(99, 102, 241, 0.3)"
          }}>
            <BarChart3 size={36} color="#fff" />
          </div>
          <h2 style={{ color: "#e2e8f0", fontSize: "24px", fontWeight: 700, margin: 0 }}>No Analytics Generated Yet</h2>
          <p style={{ color: "#64748b", fontSize: "14px", maxWidth: "400px", textAlign: "center", margin: 0 }}>
            Run the resource allocation optimizer first. It will generate interactive Plotly charts
            showing hospital maps, priority distributions, MEWS scores, and capacity gauges.
          </p>
          <button
            onClick={runAndGenerate}
            disabled={loading}
            style={{
              padding: "14px 32px",
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              border: "none", borderRadius: "12px", color: "#fff", cursor: "pointer",
              fontSize: "16px", fontWeight: 600, marginTop: "8px",
              boxShadow: "0 4px 14px rgba(99, 102, 241, 0.4)"
            }}
          >
            {loading ? "Running…" : "🚀 Run Allocation & Generate Charts"}
          </button>
        </div>
      ) : (
        /* Charts loaded — tabbed view */
        <div style={{ display: "flex", height: "calc(100vh - 72px)" }}>
          {/* Sidebar Tabs */}
          <div style={{
            width: "220px", borderRight: "1px solid rgba(255,255,255,0.06)",
            background: "rgba(15, 23, 42, 0.5)", padding: "16px 8px",
            display: "flex", flexDirection: "column", gap: "4px"
          }}>
            {tabs.map(tab => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "flex", alignItems: "center", gap: "10px",
                    padding: "12px 14px", borderRadius: "10px", border: "none",
                    background: isActive ? "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.15))" : "transparent",
                    color: isActive ? "#a5b4fc" : "#64748b",
                    cursor: "pointer", fontSize: "13px", fontWeight: isActive ? 600 : 400,
                    textAlign: "left", width: "100%", transition: "all 0.2s",
                    borderLeft: isActive ? "3px solid #6366f1" : "3px solid transparent"
                  }}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Main Chart Area */}
          <div style={{ flex: 1, padding: "0", position: "relative", overflow: "hidden" }}>
            {activeTab === "gauge" ? (
              /* Gauge Grid */
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))",
                gap: "0", height: "100%", overflow: "auto", padding: "16px"
              }}>
                {Array.from({ length: gaugeCount }, (_, i) => (
                  <div key={i} style={{
                    borderRadius: "12px", overflow: "hidden",
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)"
                  }}>
                    <iframe
                      src={`${FASTAPI}/api/resource/dashboard/plotly_gauge_${i}.html`}
                      width="100%" height="300" frameBorder="0"
                      title={`Hospital Gauge ${i}`}
                      style={{ display: "block" }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              /* Single full-page chart */
              <iframe
                src={`${FASTAPI}/api/resource/dashboard/${activeTabData?.src}`}
                width="100%" height="100%" frameBorder="0"
                title={activeTabData?.label}
                style={{ display: "block", border: "none" }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
