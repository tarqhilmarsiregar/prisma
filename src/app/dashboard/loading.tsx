export default function DashboardLoading() {
  return (
    <main
      id="main-content"
      role="status"
      aria-live="polite"
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8"
    >
      <p className="text-sm font-semibold text-slate-700">
        Memuat ruang kerja dashboard…
      </p>
      <div className="mt-6 space-y-4">
        <div className="h-24 rounded-xl border border-slate-200 bg-white" />
        <div className="h-64 rounded-xl border border-slate-200 bg-white" />
      </div>
    </main>
  );
}
