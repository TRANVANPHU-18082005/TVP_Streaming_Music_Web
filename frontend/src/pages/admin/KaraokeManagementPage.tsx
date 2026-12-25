import { useState } from "react";
import { CheckCircle2, Clock, Mic2, ShieldCheck } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminKaraokeStats } from "@/features/karaoke/hooks/useKaraokeQueries";
import KaraokeRecordingsTab from "@/features/karaoke/components/admin/KaraokeRecordingsTab";
import KaraokePermissionsTab from "@/features/karaoke/components/admin/KaraokePermissionsTab";

const KaraokeManagementPage = () => {
  const [activeTab, setActiveTab] = useState("recordings");
  const { data: statsRes } = useAdminKaraokeStats();
  const stats = statsRes?.data;

  const kpis = [
    {
      label: "Tổng bản thu",
      value: stats?.recordings?.total ?? 0,
      icon: Mic2,
      accent: "bg-primary/12 text-primary border-primary/20",
    },
    {
      label: "Chờ duyệt",
      value: stats?.recordings?.pendingReview ?? 0,
      icon: Clock,
      accent: "bg-warning/12 text-warning border-warning/25",
    },
    {
      label: "Đã duyệt",
      value: stats?.recordings?.approved ?? 0,
      icon: CheckCircle2,
      accent: "bg-success/12 text-success border-success/25",
    },
    {
      label: "Quyền upload hoạt động",
      value: stats?.permissions?.active ?? 0,
      icon: ShieldCheck,
      accent: "bg-info/12 text-info border-info/25",
    },
  ];

  const pendingCount = stats?.recordings?.pendingReview ?? 0;

  return (
    <div className="flex h-full w-full flex-col gap-5 overflow-hidden p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Quản lý Karaoke"
        subtitle="Kiểm duyệt bản thu âm cộng đồng và cấp hạn mức upload cho người dùng."
      />

      {/* 4-Card KPI Stats Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-raised"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-foreground">
                  {item.value.toLocaleString("vi-VN")}
                </p>
              </div>
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${item.accent}`}
              >
                <Icon className="size-5" />
              </span>
            </div>
          );
        })}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden"
      >
        <TabsList className="w-fit rounded-full border border-border/70 bg-surface-1 p-1">
          <TabsTrigger
            value="recordings"
            className="gap-2 rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            <Mic2 className="size-4" />
            <span>Bản thu &amp; Kiểm duyệt</span>
            {pendingCount > 0 && (
              <span className="rounded-full bg-warning px-1.5 py-0.5 font-mono tabular-nums text-[10px] font-bold text-primary-foreground">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="permissions"
            className="gap-2 rounded-full px-4 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            <ShieldCheck className="size-4" />
            <span>Quản lý quyền Upload</span>
          </TabsTrigger>
        </TabsList>

        <div className="min-h-0 flex-1 overflow-auto rounded-3xl border border-border/70 bg-card text-card-foreground shadow-raised">
          <TabsContent
            value="recordings"
            className="m-0 h-full p-4 data-[state=inactive]:hidden sm:p-5"
          >
            <KaraokeRecordingsTab />
          </TabsContent>
          <TabsContent
            value="permissions"
            className="m-0 h-full p-4 data-[state=inactive]:hidden sm:p-5"
          >
            <KaraokePermissionsTab />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default KaraokeManagementPage;
