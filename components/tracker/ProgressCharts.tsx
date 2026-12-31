"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  CartesianGrid,
  Cell,
} from "recharts";

export type WeekBarDatum = {
  day: string;
  pct: number;
  done: number;
  total: number;
};

export type StudyTrendDatum = {
  day: string;
  hours: number;
  minutes?: number;
};

export type SubjectBreakdownDatum = {
  subject: string;
  hours: number;
  minutes?: number;
};

function formatHoursTooltip(hoursValue: number): string {
  const totalMins = Math.round(hoursValue * 60);
  if (totalMins < 60) return `${totalMins} min`;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return m > 0 ? `${h}h ${m}m (${hoursValue.toFixed(2)} hrs)` : `${h} hrs`;
}

function formatAxisDuration(hoursValue: number): string {
  if (hoursValue === 0) return "0";
  if (hoursValue < 1) return `${Math.round(hoursValue * 60)}m`;
  return `${Number(hoursValue.toFixed(1))}h`;
}

export function WeeklyCompletionChart({ data }: { data: WeekBarDatum[] }) {
  return (
    <div className="h-[190px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#223247" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: "#91a2ba", fontSize: 11 }}
            axisLine={{ stroke: "#314159" }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "#91a2ba", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            cursor={{ fill: "rgba(66, 214, 160, 0.08)" }}
            contentStyle={{
              backgroundColor: "#0f1928",
              border: "1px solid #26364d",
              borderRadius: "12px",
              color: "#edf4ff",
              fontSize: "12px",
            }}
            formatter={(value) => [`${value ?? 0}%`, "Completion"]}
          />
          <Bar dataKey="pct" radius={[8, 8, 2, 2]} maxBarSize={36}>
            {data.map((entry, idx) => (
              <Cell
                key={`cell-${idx}`}
                fill={entry.pct >= 80 ? "#42d6a0" : entry.pct >= 40 ? "#77a9ff" : "#3a506b"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StudyHoursTrendChart({ data }: { data: StudyTrendDatum[] }) {
  const maxHours = Math.max(...data.map((d) => d.hours), 0.1);

  return (
    <div className="h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#42d6a0" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#42d6a0" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#223247" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: "#91a2ba", fontSize: 10 }}
            axisLine={{ stroke: "#314159" }}
            tickLine={false}
          />
          <YAxis
            domain={[0, maxHours < 1 ? Math.ceil(maxHours * 10) / 10 : "auto"]}
            tick={{ fill: "#91a2ba", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={formatAxisDuration}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0f1928",
              border: "1px solid #26364d",
              borderRadius: "12px",
              color: "#edf4ff",
              fontSize: "12px",
            }}
            formatter={(value) => [formatHoursTooltip(Number(value ?? 0)), "Focus"]}
          />
          <Area
            type="monotone"
            dataKey="hours"
            stroke="#42d6a0"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#studyGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SubjectHoursChart({ data }: { data: SubjectBreakdownDatum[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center text-xs text-[#91a2ba]">
        Log a study session to see your subject breakdown.
      </div>
    );
  }

  const maxHours = Math.max(...data.map((d) => d.hours), 0.1);

  return (
    <div className="h-[200px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 6, right: 16, left: 10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#223247" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, maxHours < 1 ? Math.ceil(maxHours * 10) / 10 : "auto"]}
            tick={{ fill: "#91a2ba", fontSize: 11 }}
            axisLine={{ stroke: "#314159" }}
            tickLine={false}
            tickFormatter={formatAxisDuration}
          />
          <YAxis
            type="category"
            dataKey="subject"
            width={90}
            tick={{ fill: "#c7d5e8", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(119, 169, 255, 0.08)" }}
            contentStyle={{
              backgroundColor: "#0f1928",
              border: "1px solid #26364d",
              borderRadius: "12px",
              color: "#edf4ff",
              fontSize: "12px",
            }}
            formatter={(value) => [formatHoursTooltip(Number(value ?? 0)), "Total"]}
          />
          <Bar
            dataKey="hours"
            fill="#77a9ff"
            radius={[0, 8, 8, 0]}
            maxBarSize={24}
            minPointSize={4}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}