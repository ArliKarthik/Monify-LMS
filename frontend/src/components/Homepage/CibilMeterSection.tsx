import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PublicCibilService, type PublicCibilCheckResponse } from "../../services/publicCibil.service";

const MIN_SCORE = 300;
const MAX_SCORE = 900;

const clampScore = (score: number) => Math.min(MAX_SCORE, Math.max(MIN_SCORE, score));
const scoreToNeedleAngle = (score: number) => ((clampScore(score) - MIN_SCORE) / (MAX_SCORE - MIN_SCORE)) * 180 - 90;
const scoreToArcAngle = (score: number) => -180 + ((clampScore(score) - MIN_SCORE) / (MAX_SCORE - MIN_SCORE)) * 180;

const toPolar = (cx: number, cy: number, radius: number, angle: number) => {
  const rad = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
};

const buildArcPath = (cx: number, cy: number, radius: number, startAngle: number, endAngle: number) => {
  const start = toPolar(cx, cy, radius, startAngle);
  const end = toPolar(cx, cy, radius, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
};

const getEligibilityText = (level: PublicCibilCheckResponse["eligibility_level"]) => {
  if (level === "HIGH") return "High eligibility";
  if (level === "MEDIUM") return "Medium eligibility";
  return "Low eligibility";
};

const getDecisionText = (decision: PublicCibilCheckResponse["system_decision"]) => {
  if (decision === "AUTO_APPROVED") return "Likely auto-approved";
  if (decision === "MANUAL_REVIEW") return "Likely manual review";
  return "Likely auto-rejected";
};

const CibilMeterSection = () => {
  const navigate = useNavigate();

  const [loanAmount, setLoanAmount] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [occupation, setOccupation] = useState("");
  const [pendingEmis, setPendingEmis] = useState("0");
  const [previousLoans, setPreviousLoans] = useState("0");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicCibilCheckResponse | null>(null);

  const needleAngle = useMemo(() => {
    if (!result) return scoreToNeedleAngle(650);
    return scoreToNeedleAngle(result.cibil_score);
  }, [result]);

  const segments = useMemo(
    () => [
      { start: 300, end: 550, color: "#ea580c" },
      { start: 550, end: 650, color: "#f59e0b" },
      { start: 650, end: 750, color: "#facc15" },
      { start: 750, end: 800, color: "#84cc16" },
      { start: 800, end: 900, color: "#16a34a" },
    ],
    []
  );

  return (
    <section className="py-20 px-6 md:px-10">
      <div className="max-w-6xl mx-auto rounded-3xl bg-gradient-to-br from-blue-100 via-cyan-50 to-emerald-100 border border-blue-200/70 shadow-xl p-6 md:p-10">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Check Your CIBIL Score Before Applying</h2>
            <p className="mt-3 text-gray-700">
              Use the same scoring and decision logic used in loan application preview. Check eligibility first, then register and apply.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3">
              <input
                type="number"
                min={1}
                value={loanAmount}
                onChange={(e) => setLoanAmount(e.target.value)}
                placeholder="Desired loan amount (Rs.)"
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              />
              <input
                type="number"
                min={1}
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(e.target.value)}
                placeholder="Monthly income (Rs.)"
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              />
              <input
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="Occupation (example: Employee)"
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  value={pendingEmis}
                  onChange={(e) => setPendingEmis(e.target.value)}
                  placeholder="Pending EMIs"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
                <input
                  type="number"
                  min={0}
                  value={previousLoans}
                  onChange={(e) => setPreviousLoans(e.target.value)}
                  placeholder="Previous loans"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setError(null);
                setResult(null);

                const loan = Number(loanAmount);
                const income = Number(monthlyIncome);
                const pending = Number(pendingEmis || "0");
                const previous = Number(previousLoans || "0");
                const occ = occupation.trim();

                if (!loan || loan <= 0) {
                  setError("Enter a valid loan amount.");
                  return;
                }
                if (!income || income <= 0) {
                  setError("Enter a valid monthly income.");
                  return;
                }
                if (!occ) {
                  setError("Occupation is required.");
                  return;
                }
                if (pending < 0 || previous < 0) {
                  setError("Pending EMIs and previous loans cannot be negative.");
                  return;
                }

                setLoading(true);
                try {
                  const data = await PublicCibilService.check({
                    loan_amount: loan,
                    monthly_income: income,
                    occupation: occ,
                    pending_emis: pending,
                    previous_loans: previous,
                  });
                  setResult(data);
                } catch (e: unknown) {
                  const maybe = e as { response?: { data?: { detail?: string } } };
                  setError(maybe?.response?.data?.detail || "Unable to calculate CIBIL score.");
                } finally {
                  setLoading(false);
                }
              }}
              className="mt-5 px-5 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-60"
            >
              {loading ? "Checking..." : "Check CIBIL Score"}
            </button>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            {result && (
              <div className="mt-4 rounded-xl bg-white/80 border border-white px-4 py-3 text-gray-800">
                <p className="font-semibold">{getEligibilityText(result.eligibility_level)}</p>
                <p className="text-sm">{getDecisionText(result.system_decision)}</p>
                <p className="text-sm">Indicative interest rate: {result.interest_rate}%</p>
                <p className="text-sm">
                  Eligible range: Rs. {Number(result.eligible_min_amount).toLocaleString("en-IN")} to Rs.{" "}
                  {Number(result.eligible_max_amount).toLocaleString("en-IN")}
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/register")}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700"
                  >
                    Register and Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="px-4 py-2 border border-gray-300 bg-white rounded-lg text-sm font-medium hover:bg-gray-50"
                  >
                    Login to Continue
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-gray-100 rounded-3xl p-6 md:p-8 border border-blue-100 shadow-md">
            <h3 className="text-4xl text-center font-semibold text-gray-900">Your CIBIL Score</h3>
            <svg viewBox="0 0 240 140" className="w-full max-w-md mx-auto mt-4">
              {segments.map((segment) => (
                <path
                  key={`${segment.start}-${segment.end}`}
                  d={buildArcPath(120, 110, 80, scoreToArcAngle(segment.start), scoreToArcAngle(segment.end))}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={10}
                  strokeLinecap="round"
                />
              ))}

              <line
                x1={120}
                y1={110}
                x2={120}
                y2={58}
                stroke="#2f3237"
                strokeWidth={4}
                strokeLinecap="round"
                transform={`rotate(${needleAngle} 120 110)`}
              />
              <circle cx={120} cy={110} r={6} fill="#2f3237" />
            </svg>
            <div className="mx-auto -mt-2 w-20 h-10 bg-gray-300 rounded-t-full" />
            <div className="text-center mt-2">
              <div className="text-6xl font-bold text-gray-900">{result?.cibil_score ?? 650}</div>
              <div className="flex justify-between text-gray-500 mt-1 px-5">
                <span>300</span>
                <span>900</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CibilMeterSection;
