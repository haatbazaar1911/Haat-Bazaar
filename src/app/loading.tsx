export default function Loading() {
  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-6 sm:px-8" aria-live="polite" aria-busy="true">
      <div className="mx-auto max-w-6xl animate-pulse">
        <div className="mb-6 flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3"><div className="h-12 w-12 rounded-xl bg-emerald-100"/><div><div className="h-4 w-28 rounded bg-slate-200"/><div className="mt-2 h-3 w-40 rounded bg-slate-100"/></div></div>
          <div className="h-10 w-28 rounded-xl bg-emerald-100"/>
        </div>
        <div className="mb-5 h-12 rounded-xl bg-white shadow-sm"/>
        <div className="mb-6 flex gap-3 overflow-hidden">{Array.from({length:6},(_,i)=><div key={i} className="h-20 min-w-24 rounded-2xl bg-white shadow-sm"/>)}</div>
        <div className="mb-4 h-6 w-44 rounded bg-slate-200"/>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({length:10},(_,i)=><div key={i} className="overflow-hidden rounded-2xl bg-white shadow-sm"><div className="aspect-square bg-emerald-50"/><div className="space-y-2 p-3"><div className="h-3 w-3/4 rounded bg-slate-200"/><div className="h-3 w-1/2 rounded bg-slate-100"/><div className="h-8 rounded-lg bg-emerald-50"/></div></div>)}</div>
        <p className="mt-6 text-center text-sm font-medium text-emerald-800">बाज़ार खुल रहा है… कृपया थोड़ी देर प्रतीक्षा करें।</p>
      </div>
    </main>
  );
}
