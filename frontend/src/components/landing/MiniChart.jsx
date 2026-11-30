export default function MiniChart() {
  return (
    <div className="flex items-end gap-2 h-28 mt-4">
      {[25, 40, 30, 70, 60, 90, 80].map((height, index) => (
        <div
          key={index}
          className="bg-orange-400 rounded-md w-6"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}