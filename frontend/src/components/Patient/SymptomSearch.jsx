"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Search, Loader2, AlertCircle } from "lucide-react"
import axios from "axios"

const FASTAPI = "http://localhost:8001"

export default function SymptomSearch() {
  const [symptoms, setSymptoms] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const submit = async () => {
    if (!symptoms.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append("symptoms", symptoms)
      const { data } = await axios.post(`${FASTAPI}/api/diagnosis/symptoms`, fd)
      setResult(data)
    } catch (e) {
      setResult({ error: e.response?.data?.detail || "Search failed" })
    }
    setLoading(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5 text-orange-600" />
          Symptom-Based Diagnosis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          FAISS + SentenceTransformers — describe symptoms in natural language to match 130+ diseases.
        </p>
        <Textarea
          rows={3}
          placeholder="e.g. persistent headache, blurred vision, nausea, sensitivity to light..."
          value={symptoms}
          onChange={(e) => setSymptoms(e.target.value)}
        />
        <Button onClick={submit} disabled={loading || !symptoms.trim()} className="w-full bg-orange-600 hover:bg-orange-700">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          {loading ? "Searching..." : "Search Diseases"}
        </Button>

        {result?.error && (
          <div className="p-3 bg-red-50 rounded-lg border border-red-200">
            <p className="text-sm text-red-600 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />{result.error}
            </p>
          </div>
        )}
        {result?.matches && (
          <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
            <p className="text-xs font-semibold text-gray-600">{result.matches.length} matches found</p>
            {result.matches.map((m, i) => (
              <div key={i} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex items-start justify-between">
                  <p className="font-semibold text-gray-800 text-sm">
                    {m.disease || m.Disease}
                  </p>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    m.similarity > 0.7 ? "bg-red-100 text-red-700" :
                    m.similarity > 0.5 ? "bg-amber-100 text-amber-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {m.similarity != null ? `${(m.similarity * 100).toFixed(0)}%` : `#${i + 1}`}
                  </span>
                </div>
                {m.symptoms && (
                  <p className="text-xs text-gray-500 mt-1">
                    {Array.isArray(m.symptoms) ? m.symptoms.join(", ") : m.symptoms}
                  </p>
                )}
                {m.precautions && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {(Array.isArray(m.precautions) ? m.precautions : [m.precautions]).map((p, j) =>
                      p ? <span key={j} className="px-1.5 py-0.5 bg-orange-50 text-orange-700 rounded text-[10px]">{p}</span> : null
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
