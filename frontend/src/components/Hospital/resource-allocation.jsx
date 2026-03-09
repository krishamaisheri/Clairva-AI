"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts"
import { Sparkles, Loader2, BarChart3, Users, Building2, MapPin, CheckCircle2, XCircle } from "lucide-react"
import axios from "axios"

const FASTAPI = "http://localhost:8001"
const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"]

export default function ResourceAllocation() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const runOptimizer = async () => {
    setLoading(true)
    setResult(null)
    try {
      const { data } = await axios.post(`${FASTAPI}/api/resource/allocate`)
      setResult(data)
    } catch (e) {
      setResult({ error: e.response?.data?.detail || "Allocation optimizer failed" })
    }
    setLoading(false)
  }

  // Build chart data from reports
  const summary = result?.reports?.patient_summary || {}
  const utilization = result?.reports?.hospital_utilization || {}
  const allocations = result?.patient_allocation || []

  // Hospital utilization bar chart data
  const utilizationData = Object.entries(utilization).map(([name, stats]) => ({
    name: name.length > 15 ? name.substring(0, 15) + "…" : name,
    fullName: name,
    capacity: stats.Capacity || 0,
    assigned: stats.Newly_Assigned || 0,
    current: stats.Current_Patients || 0,
    utilization: Math.round(stats.Utilization_Percent || 0),
  }))

  // Assignment pie chart
  const assignmentPie = [
    { name: "Assigned", value: summary.Assigned_Patients || 0 },
    { name: "Unassigned", value: summary.Unassigned_Patients || 0 },
  ]

  // Regional match pie
  const regionalPie = [
    { name: "Regional Match", value: summary.Regional_Matches || 0 },
    { name: "Cross-Region", value: (summary.Assigned_Patients || 0) - (summary.Regional_Matches || 0) },
  ]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            Resource Allocation Optimizer
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            PuLP linear programming — optimal patient-to-hospital assignments
          </p>
        </div>
        <Button onClick={runOptimizer} disabled={loading} className="bg-indigo-600 hover:bg-indigo-700">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          {loading ? "Optimizing..." : "Run Allocation"}
        </Button>
      </CardHeader>
      <CardContent>
        {result?.error && (
          <div className="p-4 bg-red-50 rounded-lg border border-red-200">
            <p className="text-sm text-red-600">{result.error}</p>
          </div>
        )}

        {result && !result.error && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-blue-50 rounded-lg p-4 text-center">
                <Users className="h-5 w-5 mx-auto text-blue-600 mb-1" />
                <p className="text-2xl font-bold text-blue-700">{summary.Total_Patients || 0}</p>
                <p className="text-xs text-blue-600">Total Patients</p>
              </div>
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <CheckCircle2 className="h-5 w-5 mx-auto text-green-600 mb-1" />
                <p className="text-2xl font-bold text-green-700">{summary.Assigned_Patients || 0}</p>
                <p className="text-xs text-green-600">Assigned</p>
              </div>
              <div className="bg-red-50 rounded-lg p-4 text-center">
                <XCircle className="h-5 w-5 mx-auto text-red-600 mb-1" />
                <p className="text-2xl font-bold text-red-700">{summary.Unassigned_Patients || 0}</p>
                <p className="text-xs text-red-600">Unassigned</p>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 text-center">
                <MapPin className="h-5 w-5 mx-auto text-purple-600 mb-1" />
                <p className="text-2xl font-bold text-purple-700">{summary.Regional_Matches || 0}</p>
                <p className="text-xs text-purple-600">Regional Matches</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-4 text-center">
                <BarChart3 className="h-5 w-5 mx-auto text-amber-600 mb-1" />
                <p className="text-2xl font-bold text-amber-700">{(summary.Average_Priority_Score || 0).toFixed(1)}</p>
                <p className="text-xs text-amber-600">Avg Priority</p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Hospital Utilization Bar Chart */}
              {utilizationData.length > 0 && (
                <Card className="lg:col-span-2">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Hospital Utilization</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={utilizationData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis />
                        <Tooltip
                          formatter={(value, name) => [value, name === "assigned" ? "Newly Assigned" : name === "capacity" ? "Total Capacity" : name]}
                          labelFormatter={(label) => {
                            const item = utilizationData.find(d => d.name === label)
                            return item ? `${item.fullName} (${item.utilization}% utilized)` : label
                          }}
                        />
                        <Legend />
                        <Bar dataKey="capacity" fill="#93c5fd" name="Capacity" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="assigned" fill="#3b82f6" name="Newly Assigned" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="current" fill="#1d4ed8" name="Current Patients" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* Assignment Donut Charts */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Assignment Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={110}>
                    <PieChart>
                      <Pie data={assignmentPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={40} innerRadius={20} label={({ name, value }) => `${name}: ${value}`}>
                        <Cell fill="#10b981" />
                        <Cell fill="#ef4444" />
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <ResponsiveContainer width="100%" height={110}>
                    <PieChart>
                      <Pie data={regionalPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={40} innerRadius={20} label={({ name, value }) => `${name}: ${value}`}>
                        <Cell fill="#8b5cf6" />
                        <Cell fill="#f59e0b" />
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Link to Full Analytics Page */}
            <div className="mt-6 p-6 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 text-center">
              <BarChart3 className="h-8 w-8 mx-auto text-indigo-400 mb-2" />
              <h3 className="text-lg font-bold text-indigo-700 mb-1">Interactive Analytics Generated</h3>
              <p className="text-sm text-indigo-500 mb-4">
                Hospital maps, sunburst charts, priority distributions, MEWS scores & capacity gauges are ready.
              </p>
              <a
                href="/analytics"
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-md"
              >
                <BarChart3 className="h-4 w-4" />
                View Full-Screen Analytics →
              </a>
            </div>

            {/* Allocation Table */}
            {allocations.length > 0 && (
              <Card className="mt-6">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Patient Assignments ({allocations.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-[300px] overflow-y-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr className="text-left text-xs text-gray-500 uppercase">
                          <th className="px-3 py-2">Patient</th>
                          <th className="px-3 py-2">Hospital</th>
                          <th className="px-3 py-2">Region</th>
                          <th className="px-3 py-2">Priority</th>
                          <th className="px-3 py-2">Match</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {allocations.slice(0, 100).map((a, i) => (
                          <tr key={i} className={`hover:bg-gray-50 ${a.Assigned_Hospital === "Unassigned" ? "bg-red-50/50" : ""}`}>
                            <td className="px-3 py-2 font-medium">{a.Patient_Name || a.Patient_ID || `P${i + 1}`}</td>
                            <td className="px-3 py-2">{a.Assigned_Hospital || "—"}</td>
                            <td className="px-3 py-2 text-xs text-gray-500">{a.Patient_Region || "—"}</td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                (a.Priority_Score || 0) > 15 ? "bg-red-100 text-red-700" :
                                (a.Priority_Score || 0) > 10 ? "bg-amber-100 text-amber-700" :
                                "bg-green-100 text-green-700"
                              }`}>
                                {(a.Priority_Score || 0).toFixed(1)}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              {a.Is_Regional_Match ? (
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                              ) : (
                                <XCircle className="h-4 w-4 text-gray-300" />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {!result && !loading && (
          <div className="py-8 text-center text-muted-foreground">
            <BarChart3 className="h-10 w-10 mx-auto opacity-30" />
            <p className="mt-3 text-sm">Click "Run Allocation" to optimize patient-to-hospital assignments using OR-based linear programming</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
