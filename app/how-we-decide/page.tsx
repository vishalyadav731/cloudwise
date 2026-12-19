"use client";

import { useState } from "react";
import Link from "next/link";

export default function Home() {
  const [users, setUsers] = useState("100");
  const [storage, setStorage] = useState("50");
  const [dataOut, setDataOut] = useState("20");
  const [osControl, setOsControl] = useState("no");
  const [campus, setCampus] = useState("no");
  const [message, setMessage] = useState("");
  const [trafficCurve] = useState<number[]>([
    20, 15, 10, 10, 15, 30, 80, 150, 220, 260, 240, 200,
    180, 210, 230, 250, 220, 190, 160, 140, 120, 90, 60, 40,
  ]);
  const [result, setResult] = useState<any>(null);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("Calculating...");
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          users: Number(users),
          storageGb: Number(storage),
          dataOutGb: Number(dataOut),
          needsOsControl: osControl === "yes",
          dataOnCampus: campus === "yes",
          trafficCurve,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Something went wrong.");
        return;
      }
      setResult(data);
      setMessage("Estimate ready!");
    } catch {
      setMessage("Could not connect to /api/estimate.");
    }
  }

  return (
    <main style={{ maxWidth: "700px", margin: "40px auto", padding: "20px", fontFamily: "sans-serif" }}>
      <h1>CloudWise — Cost & Model Advisor</h1>
      <p style={{ marginTop: "6px" }}>
        <Link href="/how-we-decide" style={{ color: "#2563eb", textDecoration: "underline" }}>
          How we decide →
        </Link>
      </p>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px", marginTop: "20px" }}>
        <label>
          Number of Users:
          <input
            type="number"
            value={users}
            onChange={(e) => setUsers(e.target.value)}
            style={{ marginLeft: "10px", padding: "6px" }}
          />
        </label>

        <label>
          Storage (GB):
          <input
            type="number"
            value={storage}
            onChange={(e) => setStorage(e.target.value)}
            style={{ marginLeft: "10px", padding: "6px" }}
          />
        </label>

        <label>
          Data Transfer Out (GB):
          <input
            type="number"
            value={dataOut}
            onChange={(e) => setDataOut(e.target.value)}
            style={{ marginLeft: "10px", padding: "6px" }}
          />
        </label>

        <label>
          OS-level control needed?
          <select
            value={osControl}
            onChange={(e) => setOsControl(e.target.value)}
            style={{ marginLeft: "10px", padding: "6px" }}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </label>

        <label>
          Must data stay on campus?
          <select
            value={campus}
            onChange={(e) => setCampus(e.target.value)}
            style={{ marginLeft: "10px", padding: "6px" }}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </label>

        <button
          type="submit"
          style={{ padding: "10px 16px", cursor: "pointer", fontWeight: "bold", marginTop: "8px" }}
        >
          Calculate Estimate
        </button>
      </form>

      {message && <p style={{ marginTop: "16px", fontWeight: "bold" }}>{message}</p>}

      {result?.recommendation && (
        <div style={{ marginTop: "20px", padding: "16px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <h2>Recommendation</h2>
          <p>
            <strong>Service Model:</strong> {result.recommendation.serviceModel} — {result.recommendation.serviceReason}
          </p>
          <p>
            <strong>Deployment Model:</strong> {result.recommendation.deploymentModel} — {result.recommendation.deploymentReason}
          </p>

          <h3 style={{ marginTop: "12px" }}>Monthly Cost Comparison (₹)</h3>
          <ul>
            {Object.values(result.monthlyComparison).map((item: any) => (
              <li key={item.label}>
                <strong>{item.label}:</strong> ₹{item.total.toLocaleString("en-IN")} (Compute: ₹{item.compute}, Storage: ₹{item.storage}, Transfer: ₹{item.transfer})
              </li>
            ))}
          </ul>

          <h3 style={{ marginTop: "16px" }}>Elasticity Simulator (24-Hour Scaling — IaaS VM Medium)</h3>
          <p><strong>Peak RPS:</strong> {result.elasticity.iaas.peakRps} req/s</p>
          <p><strong>Fixed Peak Instances:</strong> {result.elasticity.iaas.fixedPeakInstances}</p>
          <p><strong>Over-Provisioning Waste:</strong> {result.elasticity.iaas.overProvisionWastePct}%</p>
          <p><strong>Money Saved by Scaling (Monthly):</strong> ₹{result.elasticity.iaas.moneySavedByScaling.toLocaleString("en-IN")}</p>
          <p>
            <strong>SLA Breach Hours (1-hr scale-up delay):</strong>{" "}
            {result.elasticity.iaas.slaBreachHours.length > 0
              ? result.elasticity.iaas.slaBreachHours.map((h: number) => `${h}:00`).join(", ")
              : "None"}
          </p>
        </div>
      )}
    </main>
  );
}
