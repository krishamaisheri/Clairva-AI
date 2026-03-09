import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./Navbar.css";

const Navbar = () => {
    const [user, setUser] = useState(null);
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("user");
        setUser(null);
        navigate("/");
    };

    const navLinks = [
        { path: "/moderator", label: "📋 Patient Entry" },
        { path: "/Hdashboard", label: "🏥 Hospital" },
        { path: "/HPatient", label: "👥 Patients" },
        { path: "/ai", label: "🧠 AI Hub" },
        { path: "/analytics", label: "📊 Analytics" },
    ];

    return (
        <nav className="absolute top-0 left-0 w-[100%] h-[5rem] px-6 py-6 border-b-2 shadow-sm flex justify-between items-center bg-white/80 backdrop-blur-md z-50">
            <p className="logo cursor-pointer" style={{ marginBottom: 0, fontSize: "1.4rem" }} onClick={() => navigate("/")}>
                Clairva AI
            </p>
            <div className="flex items-center gap-2">
                {user && navLinks.map((link) => (
                    <button
                        key={link.path}
                        onClick={() => navigate(link.path)}
                        className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                            location.pathname === link.path
                                ? "bg-emerald-100 text-emerald-700"
                                : "text-gray-600 hover:bg-gray-100 hover:text-gray-800"
                        }`}
                    >
                        {link.label}
                    </button>
                ))}
                {user && (
                    <button
                        onClick={handleLogout}
                        className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-600 transition-colors ml-2"
                    >
                        Logout
                    </button>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
