import { UsersIcon, StethoscopeIcon, ActivityIcon, BedIcon } from "lucide-react"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface DashboardStats {
  total_staff: number
  active_doctors: number
  active_nurses: number
  total_patients: number
  total_appointments: number
}

export function SectionCards({ stats }: { stats?: DashboardStats | null }) {
  const kpis = [
    {
      title: "Total Staff",
      value: stats ? stats.total_staff.toString() : "-",
      description: "Personnel across all departments",
      icon: UsersIcon,
      color: "text-blue-600",
    },
    {
      title: "Active Doctors",
      value: stats ? stats.active_doctors.toString() : "-",
      description: "On-duty medical professionals",
      icon: StethoscopeIcon,
      color: "text-indigo-600",
    },
    {
      title: "Active Nurses",
      value: stats ? stats.active_nurses.toString() : "-",
      description: "Clinical support staff",
      icon: ActivityIcon,
      color: "text-green-600",
    },
    {
      title: "Total Patients",
      value: stats ? stats.total_patients.toString() : "-",
      description: "Registered patients",
      icon: BedIcon,
      color: "text-amber-600",
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 px-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 lg:px-6">
      {kpis.map((kpi) => (
        <Card key={kpi.title} className="bg-gradient-to-t from-primary/5 to-card dark:bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardDescription className="text-sm font-medium">
              {kpi.title}
            </CardDescription>
            <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
          </CardHeader>
          <div className="px-6 pb-4">
            <CardTitle className="text-2xl font-bold">{kpi.value}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {kpi.description}
            </p>
          </div>
        </Card>
      ))}
    </div>
  )
}
