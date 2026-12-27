export default function Loading() {
  return (
    <div aria-label="Đang tải" role="status" className="animate-pulse space-y-3 motion-reduce:animate-none">
      <div className="h-6 w-48 rounded-lg bg-line" />
      <div className="card h-64" />
    </div>
  );
}
