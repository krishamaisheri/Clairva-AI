"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bot, Loader2, FileText, Upload, Stethoscope, AlertCircle, FileImage, ShieldCheck } from "lucide-react"
import axios from "axios"
import toast from "react-hot-toast"

const FASTAPI = "http://localhost:8001"

export default function MedicalAnalysis() {
  const [loading, setLoading] = useState(false)
  const [reportFile, setReportFile] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [imageType, setImageType] = useState("brain")
  const [previousRecords, setPreviousRecords] = useState("")
  const [result, setResult] = useState(null)

  const handleReportChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setReportFile(e.target.files[0])
    }
  }

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0])
    }
  }

  const handleAnalyze = async () => {
    if (!reportFile && !imageFile && !previousRecords) {
      toast.error("Please provide at least a report, image, or previous records")
      return
    }

    setLoading(true)
    setResult(null)

    const formData = new FormData()
    if (imageFile) formData.append("image_file", imageFile)
    if (reportFile) formData.append("report_file", reportFile)
    if (imageFile) formData.append("image_type", imageType)
    if (previousRecords) formData.append("previous_records", previousRecords)

    try {
      const response = await axios.post(`${FASTAPI}/api/diagnosis/full_analysis`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      setResult(response.data)
      toast.success("Comprehensive Analysis Complete")
    } catch (e) {
      console.error(e)
      toast.error(e.response?.data?.detail || "Failed to run medical analysis")
      setResult({ error: e.response?.data?.detail || "Analysis failed." })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="shadow-sm border-indigo-100 col-span-1 lg:col-span-2">
      <CardHeader className="bg-gradient-to-r from-indigo-50 to-white border-b">
        <CardTitle className="flex items-center gap-2 text-indigo-900">
          <Stethoscope className="h-5 w-5 text-indigo-600" />
          Comprehensive Medical Analysis
        </CardTitle>
        <CardDescription>Upload medical reports (PDF/Image), scans, and records for holistic AI evaluation</CardDescription>
      </CardHeader>
      
      <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Input Column */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            
            <div className="space-y-2">
              <label className="font-semibold text-slate-700 block mb-2">1. Medical Report (Labs, PDF, OCR)</label>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  className={`w-full justify-start ${reportFile ? 'border-green-500 bg-green-50' : ''}`}
                  onClick={() => document.getElementById('report-upload').click()}
                >
                  <FileText className={`mr-2 h-4 w-4 ${reportFile ? 'text-green-600' : 'text-slate-400'}`} />
                  {reportFile ? reportFile.name : "Upload Lab Report / PDF"}
                </Button>
                <input id="report-upload" type="file" accept=".pdf,.png,.jpg,.jpeg" className="hidden" onChange={handleReportChange} />
              </div>
            </div>

            <div className="p-4 bg-slate-50 rounded-lg border space-y-3">
              <label className="font-semibold text-slate-700 block mb-2">2. Medical Scan (Optional)</label>
              
              <Select value={imageType} onValueChange={setImageType}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select Scan Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="brain">Brain MRI Scan</SelectItem>
                  <SelectItem value="chest">Chest X-Ray</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  className={`w-full justify-start bg-white ${imageFile ? 'border-indigo-500 bg-indigo-50' : ''}`}
                  onClick={() => document.getElementById('scan-upload').click()}
                >
                  <FileImage className={`mr-2 h-4 w-4 ${imageFile ? 'text-indigo-600' : 'text-slate-400'}`} />
                  {imageFile ? imageFile.name : "Upload Image Scan"}
                </Button>
                <input id="scan-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="font-semibold text-slate-700 block mb-2">3. Patient History & Notes</label>
              <Textarea 
                placeholder="Enter patient history, symptoms, or previous records..." 
                className="h-24 resize-none"
                value={previousRecords}
                onChange={(e) => setPreviousRecords(e.target.value)}
              />
            </div>

          </div>

          <Button onClick={handleAnalyze} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
            {loading ? "Generating Holistic Analysis..." : "Run Comprehensive AI Analysis"}
          </Button>
        </div>

        {/* Results Column */}
        <div className="bg-slate-50 border rounded-xl p-5 min-h-[400px]">
           {loading ? (
             <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3">
               <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
               <p className="text-sm font-medium animate-pulse">Running advanced diagnostic agent...</p>
             </div>
           ) : result ? (
             result.error ? (
              <div className="h-full flex flex-col items-center justify-center text-red-400 space-y-3">
                <AlertCircle className="h-8 w-8" />
                <p className="text-sm font-medium">{result.error}</p>
              </div>
             ) : (
               <div className="space-y-4 h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                 <div className="flex items-center gap-2 border-b pb-3">
                   <ShieldCheck className="h-5 w-5 text-green-600" />
                   <h3 className="font-semibold text-green-800">Diagnostic Report Active</h3>
                 </div>
                 
                 {result.prediction && (
                    <div className="p-3 bg-white rounded-lg border border-indigo-100 shadow-sm">
                      <p className="text-xs text-slate-500 uppercase font-semibold mb-1">Neural Network Finding</p>
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-slate-800 capitalize">{result.prediction.replace('_', ' ')}</span>
                        <span className={`px-2 py-1 rounded-md text-xs font-bold ${result.confidence > 90 ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {result.confidence}% Confidence
                        </span>
                      </div>
                    </div>
                 )}

                 {result.analysis_text && (
                   <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-headings:text-indigo-900 border p-4 rounded-lg bg-white mt-4">
                      {result.analysis_text.split('\n').map((paragraph, idx) => {
                        if (paragraph.startsWith('Medical Analysis Report') || paragraph.startsWith('Date:')) return null;
                        if (paragraph.includes('**')) { // Basic bold Markdown rendering
                            return <p key={idx} dangerouslySetInnerHTML={{ __html: paragraph.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                        }
                        return <p key={idx} className="mb-2 text-slate-700">{paragraph}</p>
                      })}
                   </div>
                 )}

                 {result.report_text && (
                   <div className="mt-4 border-t pt-4">
                     <p className="text-xs text-slate-500 uppercase font-semibold mb-2 flex items-center gap-2">
                       <FileText className="h-3 w-3" /> Extracted Text (OCR / PDF)
                     </p>
                     <div className="bg-white p-3 rounded-lg border text-xs text-slate-600 font-mono h-32 overflow-y-auto">
                       {result.report_text}
                     </div>
                   </div>
                 )}
               </div>
             )
           ) : (
             <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3">
               <Bot className="h-10 w-10 opacity-20" />
               <p className="text-sm font-medium">Results will render here</p>
               <p className="text-xs text-center max-w-[250px]">The agent will evaluate images via CNN, parse text via OCR, and synthesize via LLM.</p>
             </div>
           )}
        </div>
      </CardContent>
    </Card>
  )
}
