"use client"

import { useNavigate, useLocation } from "react-router-dom"
import { Activity, BarChart3, Users, Box, Home, Brain } from "lucide-react"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

export default function DashboardSidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  const menuItems = [
    { icon: Home, label: "Dashboard", path: "/Hdashboard" },
    { icon: Users, label: "Patients", path: "/HPatient" },
    { icon: Box, label: "Patient Entry", path: "/moderator" },
    { icon: Brain, label: "AI Hub", path: "/ai" },
    { icon: BarChart3, label: "Analytics", path: "/analytics" },
    { icon: Activity, label: "Login / Signup", path: "/" },
  ]

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-4">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
          <Activity className="h-6 w-6 text-primary" />
          <span className="font-bold text-xl">Clairva AI</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === item.path}
                  >
                    <a
                      href={item.path}
                      onClick={(e) => { e.preventDefault(); navigate(item.path); }}
                      className="flex items-center gap-2"
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
