import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";

const DEFAULT_RUBRIC = {
  skillsRelevance: { label: "Skills", maxPoints: 25 },
  projectsAndExperience: { label: "Projects & Exp", maxPoints: 25 },
  educationAndQualifications: { label: "Education", maxPoints: 10 },
  structureAndCompleteness: { label: "Structure", maxPoints: 15 },
  keywordRelevance: { label: "Keywords", maxPoints: 15 },
  readabilityAndLanguage: { label: "Readability", maxPoints: 10 },
};

export function getScoreTier(score) {
  if (score >= 80) {
    return {
      label: "Strong",
      stroke: "#10B981",
      badgeClass:
        "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    };
  }
  if (score >= 60) {
    return {
      label: "Solid",
      stroke: "#7C3AED",
      badgeClass:
        "bg-violetBrand-100 dark:bg-violetBrand-600/20 text-violetBrand-600 dark:text-violet-300 border-violet-200 dark:border-violet-800",
    };
  }
  return {
    label: "Needs Work",
    stroke: "#F59E0B",
    badgeClass:
      "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  };
}

export function ScoreGauge({ score = 0 }) {
  const normalized = Math.max(0, Math.min(100, Math.round(score)));
  const tier = getScoreTier(normalized);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (normalized / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-navy-700"
            strokeWidth="12"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={tier.stroke}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-navy-900 dark:text-white">{normalized}</span>
          <span className="text-xs font-medium text-slate-400">out of 100</span>
        </div>
      </div>
      <span
        className={`mt-2 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${tier.badgeClass}`}
      >
        {tier.label} Profile
      </span>
    </div>
  );
}

export function ScoreBreakdownCharts({ scoreBreakdown = {}, rubric = DEFAULT_RUBRIC }) {
  const chartData = Object.entries(DEFAULT_RUBRIC).map(([key, fallbackMeta]) => {
    const meta = rubric?.[key] || fallbackMeta;
    const raw = Number(scoreBreakdown?.[key] || 0);
    const max = meta.maxPoints || fallbackMeta.maxPoints;
    const percentage = max > 0 ? Math.round((raw / max) * 100) : 0;

    return {
      key,
      name: fallbackMeta.label,
      fullName: meta.label,
      score: raw,
      maxPoints: max,
      percentage,
    };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="min-w-0 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-1">
          Category Score Percentage
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Normalized % achieved in each 100-point rubric category
        </p>
        <div className="h-60 sm:h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.25} horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748B" }} unit="%" />
              <YAxis
                type="category"
                dataKey="name"
                width={74}
                tick={{ fontSize: 11, fill: "#64748B" }}
              />
              <Tooltip
                formatter={(_value, _name, props) => [
                  `${props.payload.score} / ${props.payload.maxPoints} pts (${props.payload.percentage}%)`,
                  props.payload.fullName,
                ]}
                contentStyle={{
                  borderRadius: "10px",
                  borderColor: "#CBD5E1",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="percentage" fill="#7C3AED" radius={[0, 6, 6, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="min-w-0 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-1">
          Competency Radar
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Visual balance across skills, experience, structure, and readability
        </p>
        <div className="h-60 sm:h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={chartData} cx="50%" cy="50%" outerRadius="62%">
              <PolarGrid stroke="#94A3B8" strokeOpacity={0.3} />
              <PolarAngleAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748B" }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Score %"
                dataKey="percentage"
                stroke="#7C3AED"
                fill="#7C3AED"
                fillOpacity={0.28}
              />
              <Tooltip
                formatter={(value, _name, props) => [
                  `${props.payload.score} / ${props.payload.maxPoints} pts (${value}%)`,
                  props.payload.fullName,
                ]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
