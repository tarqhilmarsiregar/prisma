export default function Loading() {
  return (
    <main
      id="main-content"
      role="status"
      aria-live="polite"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <p className="text-sm font-semibold text-slate-700">
        Memuat etalase karya terverifikasi…
      </p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-80 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="aspect-video w-full rounded-lg bg-slate-100" />
            <div className="mt-4 h-5 w-3/4 rounded bg-slate-100" />
            <div className="mt-2 h-4 w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </main>
  );
}
