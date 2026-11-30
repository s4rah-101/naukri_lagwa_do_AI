export default function CircularProgress({ value }) {
  return (
    <div className="relative w-28 h-28 mx-auto">
      <svg className="w-28 h-28 rotate-[-90deg]">
        <circle
          cx="56"
          cy="56"
          r="45"
          stroke="#E5E7EB"
          strokeWidth="10"
          fill="none"
        />

        <circle
          cx="56"
          cy="56"
          r="45"
          stroke="#22C55E"
          strokeWidth="10"
          fill="none"
          strokeDasharray="283"
          strokeDashoffset={283 - (283 * value) / 100}
          strokeLinecap="round"
        />
      </svg>

      <div className="absolute inset-0 flex items-center justify-center text-3xl font-black">
        {value}%
      </div>
    </div>
  );
}