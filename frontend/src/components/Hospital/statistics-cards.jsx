"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Bed, Users, Ambulance, Syringe, UserRound, Loader2 } from "lucide-react"
import axios from "axios"

const FASTAPI = "http://localhost:8001"
const EXPRESS = "http://localhost:8000"

export default function StatisticsCards() {
  const [stats, setStats] = useState([
    { title: "Hospitals", value: "—", change: "loading", icon: Bed },
    { title: "Total Patients", value: "—", change: "loading", icon: UserRound },
    { title: "Suppliers", value: "—", change: "loading", icon: Syringe },
    { title: "ML Models", value: "—", change: "loading", icon: Ambulance },
    { title: "LLM Engine", value: "—", change: "loading", icon: Users },
  ])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [healthRes, hospitalsRes, suppliersRes, patientsRes] = await Promise.allSettled([
          axios.get(`${FASTAPI}/api/health`),
          axios.get(`${FASTAPI}/api/resource/hospitals`),
          axios.get(`${FASTAPI}/api/resource/suppliers`),
          axios.get(`${EXPRESS}/patient/fetch`, { withCredentials: true }),
        ])

        const health = healthRes.status === "fulfilled" ? healthRes.value.data : null
        const hospitals = hospitalsRes.status === "fulfilled" ? hospitalsRes.value.data.hospitals : []
        const suppliers = suppliersRes.status === "fulfilled" ? suppliersRes.value.data.suppliers : []
        const patients = patientsRes.status === "fulfilled" ? patientsRes.value.data.patients : []

        const triageOk = health && !health.modules?.triage?.testing_mode
        const llmOk = health && health.modules?.llm_engine?.available

        setStats([
          { title: "Hospitals", value: `${hospitals.length}`, change: hospitals.length > 0 ? "active" : "no data", icon: Bed },
          { title: "Total Patients", value: `${patients.length}`, change: `registered`, icon: UserRound },
          { title: "Suppliers", value: `${suppliers.length}`, change: suppliers.length > 0 ? "active" : "no data", icon: Syringe },
          { title: "ML Models", value: triageOk ? "Live" : "Test Mode", change: triageOk ? "+active" : "simulated", icon: Ambulance },
          { title: "LLM Engine", value: llmOk ? "Online" : "Offline", change: llmOk ? "+active" : "set API key", icon: Users },
        ])
      } catch (err) {
        console.error("Stats fetch error:", err)
      }
    }
    fetchData()
  }, [])

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className={`text-xs ${stat.change.startsWith("+") ? "text-green-500" : stat.change === "loading" ? "text-muted-foreground" : stat.change.startsWith("-") ? "text-red-500" : "text-muted-foreground"}`}>
              {stat.change}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
