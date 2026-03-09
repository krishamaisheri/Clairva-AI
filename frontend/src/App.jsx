import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from 'react-hot-toast';
import AuthPage from "./components/AuthPage/AuthPage";
import ModeratorInterface from "./components/Moderator/Moderator";
import Navbar from "./components/Navbar/Navbar";
import Page from "./components/Hospital/page";
import PatientDashboard from "./components/Patient/PatientDashboard";
import AIDashboard from "./components/AI/AIDashboard";
import AllocationAnalytics from "./components/Hospital/AllocationAnalytics";

const App = () => {

  return (
    <>
      <Toaster/>
      <BrowserRouter>
        <Routes>
        <Route path="/" element={
            <>
              <Navbar/>
              <AuthPage/>
            </>
          } />
        <Route path="/moderator" element={ // Moderator Interface
              <ModeratorInterface/>
          } />
        <Route path="/Hdashboard" element={ // Hospital Dashboard
              <Page/>
          } />
        <Route path="/HPatient" element={ // Hospital Patients
              <PatientDashboard/>
          } />
        <Route path="/ai" element={ // AI Clinical Decision Support
              <AIDashboard/>
          } />
        <Route path="/analytics" element={ // Allocation Analytics
              <AllocationAnalytics/>
          } />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App

