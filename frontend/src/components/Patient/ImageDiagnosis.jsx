"use client"

import { useState, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles, Loader2, Upload, FileImage, AlertCircle, CheckCircle2 } from "lucide-react"
import axios from "axios"

const FASTAPI = "http://localhost:8001"

export default function ImageDiagnosis() {
  const [imageType, setImageType] = useState("brain")
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const fileRef = useRef(null)

  const handleFile = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setFile(f)
    setResult(null)
    const reader = new FileReader()
    reader.onloadend = () => setPreview(reader.result)
    reader.readAsDataURL(f)
  }

  const submit = async () => {
    if (!file) return
    setLoading(true)
    setResult(null)
    try {
      const fd = new FormData()
      fd.append("image_file", file)
      fd.append("image_type", imageType)
      const { data } = await axios.post(`${FASTAPI}/api/diagnosis/analyze`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      setResult(data)
    } catch (e) {
      setResult({ error: e.response?.data?.detail || "Analysis failed" })
    }
    setLoading(false)
  }

  const isNormal = result?.prediction === "Normal" || result?.prediction === "No Tumor"

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileImage className="h-5 w-5 text-cyan-600" />
          Medical Image Diagnosis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {["brain", "chest"].map((t) => (
            <button
              key={t}
              onClick={() => setImageType(t)}
              className={`p-3 rounded-lg border-2 transition-all text-center ${
                imageType === t
                  ? "border-cyan-500 bg-cyan-50 text-cyan-700"
                  : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              <p className="text-xl mb-0.5">{t === "brain" ? "🧠" : "🫁"}</p>
              <p className="text-sm font-semibold">{t === "brain" ? "Brain MRI" : "Chest X-Ray"}</p>
              <p className="text-[10px]">{t === "brain" ? "Tumor Detection" : "Pneumonia"}</p>
            </button>
          ))}
        </div>

        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-cyan-400 hover:bg-cyan-50/30 transition-all"
        >
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-40 mx-auto rounded-lg shadow" />
          ) : (
            <>
              <Upload className="h-8 w-8 mx-auto text-gray-400" />
              <p className="text-sm text-gray-500 mt-2">Click to upload image</p>
              <p className="text-xs text-gray-400">PNG, JPG up to 10MB</p>
            </>
          )}
        </div>

        <Button onClick={submit} disabled={loading || !file} className="w-full bg-cyan-600 hover:bg-cyan-700">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          {loading ? "Analyzing..." : "Analyze Image"}
        </Button>

        {result?.error && (
          <div className="p-3 bg-red-50 rounded-lg border border-red-200">
            <p className="text-sm text-red-600 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />{result.error}
            </p>
          </div>
        )}
        {result && !result.error && (
          <div className="space-y-3">
            <div className={`p-3 rounded-lg ${isNormal ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
              <div className="flex items-center gap-2">
                {isNormal ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <AlertCircle className="h-5 w-5 text-red-600" />}
                <span className={`font-bold ${isNormal ? "text-green-700" : "text-red-700"}`}>{result.prediction}</span>
              </div>
              {result.confidence != null && (
                <p className="text-xs text-gray-600 mt-1">{result.confidence}% confidence{result.testing_mode && " (test mode)"}</p>
              )}
            </div>
            {result.probabilities && (
              <div className="space-y-1.5">
                {Object.entries(result.probabilities).map(([label, pct]) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 w-20 text-right truncate">{label}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs font-semibold text-gray-700 w-10">{pct}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
