import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Brain, MessageSquare, ClipboardList, Stethoscope, Send,
  Loader2, Activity, Heart, Thermometer, Bot, User, Sparkles, Home, Users, BarChart3, ClipboardEdit,
} from "lucide-react";

const API = "http://localhost:8001";

// ─── Reusable Components ───────────────────────────

const GlassCard = ({ children, className = "" }) => (
  <div className={`bg-white/60 backdrop-blur-xl border border-white/20 rounded-2xl shadow-lg ${className}`}>{children}</div>
);

const PulseIndicator = ({ active }) => (
  <span className="relative flex h-2.5 w-2.5">
    {active && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />}
    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${active ? "bg-emerald-500" : "bg-gray-300"}`} />
  </span>
);

const FormField = ({ label, icon: Icon, children }) => (
  <div className="space-y-1.5">
    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">
      {Icon && <Icon size={12} />}{label}
    </label>
    {children}
  </div>
);

const inputClass = "w-full px-3 py-2.5 bg-white/80 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all outline-none";

// ─── Tab 1: Triage Explain ─────────────────────────

const TriageExplain = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({
    Age: "", Gender: "Male", Heart_Rate: "", Systolic_BP: "", Diastolic_BP: "",
    Oxygen_Saturation: "", Respiratory_Rate: "", Body_Temperature: "",
    Glasgow_Coma_Scale: "15", Pain_Level: "5", Symptoms: "",
    Consciousness_Level: "Alert", Arrival_Mode: "Walk-in",
  });
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.Age || !form.Symptoms) return;
    setLoading(true); setResult(null);
    try { const { data } = await axios.post(`${API}/api/triage/explain`, form); setResult(data); }
    catch (e) { setResult({ error: e.response?.data?.detail || "Request failed" }); }
    setLoading(false);
  };

  const priorityColor = { Immediate: "from-red-500 to-rose-600", Urgent: "from-amber-500 to-orange-600", Delayed: "from-emerald-500 to-green-600" };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <GlassCard className="p-6 space-y-5">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Activity size={20} className="text-emerald-600" /> Patient Vitals</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Age" icon={User}><input className={inputClass} type="number" placeholder="e.g. 45" value={form.Age} onChange={(e) => update("Age", e.target.value)} /></FormField>
          <FormField label="Gender"><select className={inputClass} value={form.Gender} onChange={(e) => update("Gender", e.target.value)}><option>Male</option><option>Female</option></select></FormField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="Heart Rate" icon={Heart}><input className={inputClass} type="number" placeholder="bpm" value={form.Heart_Rate} onChange={(e) => update("Heart_Rate", e.target.value)} /></FormField>
          <FormField label="BP (Sys)"><input className={inputClass} type="number" placeholder="mmHg" value={form.Systolic_BP} onChange={(e) => update("Systolic_BP", e.target.value)} /></FormField>
          <FormField label="BP (Dia)"><input className={inputClass} type="number" placeholder="mmHg" value={form.Diastolic_BP} onChange={(e) => update("Diastolic_BP", e.target.value)} /></FormField>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="SpO2 %"><input className={inputClass} type="number" placeholder="%" value={form.Oxygen_Saturation} onChange={(e) => update("Oxygen_Saturation", e.target.value)} /></FormField>
          <FormField label="Resp Rate"><input className={inputClass} type="number" placeholder="/min" value={form.Respiratory_Rate} onChange={(e) => update("Respiratory_Rate", e.target.value)} /></FormField>
          <FormField label="Temp °C" icon={Thermometer}><input className={inputClass} type="number" step="0.1" placeholder="°C" value={form.Body_Temperature} onChange={(e) => update("Body_Temperature", e.target.value)} /></FormField>
        </div>
        <FormField label="Symptoms"><textarea className={`${inputClass} resize-none`} rows={2} placeholder="e.g. chest pain, dizziness..." value={form.Symptoms} onChange={(e) => update("Symptoms", e.target.value)} /></FormField>
        <button onClick={submit} disabled={loading || !form.Age || !form.Symptoms} className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-emerald-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}{loading ? "Analyzing..." : "Run AI Triage"}
        </button>
      </GlassCard>
      <div className="space-y-4">
        {result?.error && <GlassCard className="p-4 border-red-200 bg-red-50/60"><p className="text-red-600 text-sm">{result.error}</p></GlassCard>}
        {result?.prediction && (
          <div className={`bg-gradient-to-br ${priorityColor[result.prediction.priority] || "from-gray-500 to-gray-600"} rounded-2xl p-6 text-white shadow-xl`}>
            <p className="text-xs font-medium uppercase tracking-widest opacity-80 mb-1">Triage Classification</p>
            <p className="text-3xl font-black">{result.prediction.priority}</p>
            <p className="text-sm opacity-90 mt-1">{result.prediction.confidence}% confidence{result.prediction.testing_mode && " (testing mode)"}</p>
          </div>
        )}
        {result?.ai_explanation && (
          <GlassCard className="p-6"><h4 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3"><Brain size={16} className="text-violet-600" /> AI Clinical Reasoning</h4>
            <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto pr-2">{result.ai_explanation}</div>
          </GlassCard>
        )}
        {!result && !loading && <GlassCard className="p-12 flex flex-col items-center justify-center text-gray-400"><Brain size={48} strokeWidth={1} /><p className="mt-4 text-sm">Fill in patient vitals and click "Run AI Triage"</p></GlassCard>}
      </div>
    </div>
  );
};

// ─── Tab 2: AI Chat ────────────────────────────────

const AIChat = () => {
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hello! I'm Clairva AI, your medical assistant. Ask me about triage, conditions, diagnostics, hospital capacity, or any clinical questions." }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim(); setInput("");
    setMessages((m) => [...m, { role: "user", content: userMsg }]);
    setLoading(true);
    try { const { data } = await axios.post(`${API}/api/assistant/chat`, { message: userMsg }); setMessages((m) => [...m, { role: "assistant", content: data.response }]); }
    catch { setMessages((m) => [...m, { role: "assistant", content: "Sorry, I couldn't process that request." }]); }
    setLoading(false);
  };

  return (
    <GlassCard className="flex flex-col h-[600px]">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
            {msg.role === "assistant" && <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0"><Bot size={16} className="text-white" /></div>}
            <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user" ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-br-md" : "bg-white/80 text-gray-700 border border-gray-100 rounded-bl-md shadow-sm"}`}>{msg.content}</div>
            {msg.role === "user" && <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0"><User size={16} className="text-gray-600" /></div>}
          </div>
        ))}
        {loading && <div className="flex gap-3"><div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0"><Bot size={16} className="text-white" /></div><div className="bg-white/80 border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm"><div className="flex gap-1.5"><span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} /><span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} /><span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} /></div></div></div>}
      </div>
      <div className="p-4 border-t border-gray-100">
        <div className="flex gap-2">
          <input className={`${inputClass} flex-1`} placeholder="Ask about triage, conditions, diagnostics..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
          <button onClick={send} disabled={loading || !input.trim()} className="px-4 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50"><Send size={18} /></button>
        </div>
        <p className="text-[10px] text-gray-400 mt-2 text-center">AI suggestions require physician confirmation.</p>
      </div>
    </GlassCard>
  );
};

// ─── Tab 3: Patient Summary ────────────────────────

const PatientSummary = () => {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState({ Age: "", Gender: "Male", Symptoms: "", Heart_Rate: "", Systolic_BP: "", Diastolic_BP: "", Oxygen_Saturation: "", Body_Temperature: "", Pain_Level: "3", Known_Allergies: "None", Medication_History: "None", Initial_Diagnosis: "", Arrival_Mode: "Walk-in" });
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.Age || !form.Symptoms) return;
    setLoading(true); setSummary(null);
    try { const { data } = await axios.post(`${API}/api/patient/summarize`, form); setSummary(data); }
    catch (e) { setSummary({ error: e.response?.data?.detail || "Request failed" }); }
    setLoading(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <GlassCard className="p-6 space-y-4">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><ClipboardList size={20} className="text-blue-600" /> Patient Data</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Age"><input className={inputClass} type="number" placeholder="45" value={form.Age} onChange={(e) => update("Age", e.target.value)} /></FormField>
          <FormField label="Gender"><select className={inputClass} value={form.Gender} onChange={(e) => update("Gender", e.target.value)}><option>Male</option><option>Female</option></select></FormField>
        </div>
        <FormField label="Symptoms"><textarea className={`${inputClass} resize-none`} rows={2} placeholder="Chief complaints..." value={form.Symptoms} onChange={(e) => update("Symptoms", e.target.value)} /></FormField>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="HR"><input className={inputClass} type="number" value={form.Heart_Rate} onChange={(e) => update("Heart_Rate", e.target.value)} /></FormField>
          <FormField label="BP (Sys)"><input className={inputClass} type="number" value={form.Systolic_BP} onChange={(e) => update("Systolic_BP", e.target.value)} /></FormField>
          <FormField label="SpO2"><input className={inputClass} type="number" value={form.Oxygen_Saturation} onChange={(e) => update("Oxygen_Saturation", e.target.value)} /></FormField>
        </div>
        <FormField label="Allergies"><input className={inputClass} placeholder="e.g. Penicillin, None" value={form.Known_Allergies} onChange={(e) => update("Known_Allergies", e.target.value)} /></FormField>
        <FormField label="Initial Diagnosis"><input className={inputClass} placeholder="e.g. Suspected MI" value={form.Initial_Diagnosis} onChange={(e) => update("Initial_Diagnosis", e.target.value)} /></FormField>
        <button onClick={submit} disabled={loading || !form.Age || !form.Symptoms} className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}{loading ? "Generating..." : "Generate Case Summary"}
        </button>
      </GlassCard>
      <div>
        {summary?.error && <GlassCard className="p-4 border-red-200 bg-red-50/60"><p className="text-red-600 text-sm">{summary.error}</p></GlassCard>}
        {summary?.summary && <GlassCard className="p-6"><h4 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3"><ClipboardList size={16} className="text-blue-600" /> AI Case Summary</h4><div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap max-h-[500px] overflow-y-auto pr-2">{summary.summary}</div></GlassCard>}
        {!summary && !loading && <GlassCard className="p-12 flex flex-col items-center justify-center text-gray-400 h-full"><ClipboardList size={48} strokeWidth={1} /><p className="mt-4 text-sm">Fill patient data to generate a case summary</p></GlassCard>}
      </div>
    </div>
  );
};

// ─── Tab 4: Treatment Recommend ────────────────────

const TreatmentRecommend = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({ Age: "", Gender: "Male", Symptoms: "", Heart_Rate: "", Systolic_BP: "", Diastolic_BP: "", Oxygen_Saturation: "", Glasgow_Coma_Scale: "15", Pain_Level: "5", Known_Allergies: "None", Medication_History: "None", diagnosis: "" });
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.Age || !form.Symptoms) return;
    setLoading(true); setResult(null);
    try { const { data } = await axios.post(`${API}/api/diagnosis/recommend`, form); setResult(data); }
    catch (e) { setResult({ error: e.response?.data?.detail || "Request failed" }); }
    setLoading(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <GlassCard className="p-6 space-y-4">
        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Stethoscope size={20} className="text-rose-600" /> Clinical Data</h3>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Age"><input className={inputClass} type="number" placeholder="45" value={form.Age} onChange={(e) => update("Age", e.target.value)} /></FormField>
          <FormField label="Gender"><select className={inputClass} value={form.Gender} onChange={(e) => update("Gender", e.target.value)}><option>Male</option><option>Female</option></select></FormField>
        </div>
        <FormField label="Symptoms"><textarea className={`${inputClass} resize-none`} rows={2} placeholder="e.g. chest pain, shortness of breath" value={form.Symptoms} onChange={(e) => update("Symptoms", e.target.value)} /></FormField>
        <FormField label="Diagnosis"><input className={inputClass} placeholder="e.g. Suspected pneumonia" value={form.diagnosis} onChange={(e) => update("diagnosis", e.target.value)} /></FormField>
        <div className="grid grid-cols-3 gap-4">
          <FormField label="HR"><input className={inputClass} type="number" value={form.Heart_Rate} onChange={(e) => update("Heart_Rate", e.target.value)} /></FormField>
          <FormField label="BP"><input className={inputClass} type="number" value={form.Systolic_BP} onChange={(e) => update("Systolic_BP", e.target.value)} /></FormField>
          <FormField label="SpO2"><input className={inputClass} type="number" value={form.Oxygen_Saturation} onChange={(e) => update("Oxygen_Saturation", e.target.value)} /></FormField>
        </div>
        <FormField label="Allergies"><input className={inputClass} value={form.Known_Allergies} onChange={(e) => update("Known_Allergies", e.target.value)} /></FormField>
        <button onClick={submit} disabled={loading || !form.Age || !form.Symptoms} className="w-full py-3 bg-gradient-to-r from-rose-600 to-pink-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}{loading ? "Analyzing..." : "Get Treatment Guidelines"}
        </button>
      </GlassCard>
      <div>
        {result?.error && <GlassCard className="p-4 border-red-200 bg-red-50/60"><p className="text-red-600 text-sm">{result.error}</p></GlassCard>}
        {result?.recommendations && <GlassCard className="p-6"><h4 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3"><Stethoscope size={16} className="text-rose-600" /> AI Treatment Guidelines</h4><div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap max-h-[500px] overflow-y-auto pr-2">{result.recommendations}</div><p className="text-[10px] text-gray-400 mt-4 pt-3 border-t border-gray-100">⚠ Guidelines only — physician review required.</p></GlassCard>}
        {!result && !loading && <GlassCard className="p-12 flex flex-col items-center justify-center text-gray-400 h-full"><Stethoscope size={48} strokeWidth={1} /><p className="mt-4 text-sm">Enter clinical data for AI treatment guidelines</p></GlassCard>}
      </div>
    </div>
  );
};

// ─── Main Dashboard ────────────────────────────────

const tabs = [
  { id: "triage", label: "AI Triage", icon: Brain, color: "emerald", component: TriageExplain },
  { id: "chat", label: "AI Chat", icon: MessageSquare, color: "violet", component: AIChat },
  { id: "summary", label: "Case Summary", icon: ClipboardList, color: "blue", component: PatientSummary },
  { id: "treatment", label: "Treatment", icon: Stethoscope, color: "rose", component: TreatmentRecommend },
];

const colorMap = {
  emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-500", icon: "text-emerald-600" },
  violet: { bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-500", icon: "text-violet-600" },
  blue: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-500", icon: "text-blue-600" },
  rose: { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-500", icon: "text-rose-600" },
};

const AIDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("triage");
  const [health, setHealth] = useState(null);

  useEffect(() => { axios.get(`${API}/api/health`).then((r) => setHealth(r.data)).catch(() => {}); }, []);

  const ActiveComponent = tabs.find((t) => t.id === activeTab)?.component;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-emerald-50/30">
      <div className="bg-white/70 backdrop-blur-xl border-b border-gray-200/50 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20"><Brain size={22} className="text-white" /></div>
            <div><h1 className="text-xl font-black text-gray-900 tracking-tight">Clairva AI Hub</h1><p className="text-[11px] text-gray-500">LLM-Powered Clinical Intelligence</p></div>
          </div>
          <div className="flex items-center gap-4">
            {health && (
              <div className="hidden md:flex items-center gap-3 text-xs text-gray-500">
                <div className="flex items-center gap-1.5"><PulseIndicator active={!health.modules?.triage?.testing_mode} />ML</div>
                <div className="flex items-center gap-1.5"><PulseIndicator active={health.modules?.llm_engine?.available} />LLM</div>
              </div>
            )}
            <div className="hidden md:flex items-center gap-3 text-xs font-medium text-gray-500">
              <button onClick={() => navigate("/Hdashboard")} className="flex items-center gap-1 hover:text-gray-800 transition-colors"><Home size={14} />Hospital</button>
              <button onClick={() => navigate("/HPatient")} className="flex items-center gap-1 hover:text-gray-800 transition-colors"><Users size={14} />Patients</button>
              <button onClick={() => navigate("/moderator")} className="flex items-center gap-1 hover:text-gray-800 transition-colors"><ClipboardEdit size={14} />Patient Entry</button>
              <button onClick={() => navigate("/analytics")} className="flex items-center gap-1 hover:text-gray-800 transition-colors"><BarChart3 size={14} />Analytics</button>
            </div>
            <button onClick={() => navigate("/")} className="text-xs text-gray-500 hover:text-gray-700 transition-colors">← Back</button>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const colors = colorMap[tab.color];
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${active ? `${colors.bg} ${colors.text} border-2 ${colors.border} shadow-sm` : "text-gray-500 hover:text-gray-700 hover:bg-gray-100 border-2 border-transparent"}`}>
                <tab.icon size={16} className={active ? colors.icon : ""} />{tab.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-6 py-6">{ActiveComponent && <ActiveComponent />}</div>
    </div>
  );
};

export default AIDashboard;
