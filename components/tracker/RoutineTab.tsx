"use client";
import { Trash2 } from "lucide-react";
import type { TrackerData } from "@/types/tracker";
type Props = { data: TrackerData; deleteRoutineBlock: (id: string) => void } & Record<string, unknown>;
export default function RoutineTab({ data, deleteRoutineBlock }: Props) {
  return <section className="mt-5 rounded-[24px] border border-[#26364d] bg-[#121e30] p-5 text-[#edf4ff]"><h2 className="text-lg font-bold">Routine</h2><p className="mt-2 text-sm text-[#91a2ba]">Plan your daily routine blocks.</p><div className="mt-4 space-y-2">{data.routine.map((r) => <div key={r.id} className="flex items-center gap-3 rounded-xl border border-[#26364d] bg-[#0f1928] p-3"><div className="w-20 text-xs font-bold text-[#42d6a0]">{r.time}</div><div className="min-w-0 flex-1"><div className="text-sm font-semibold text-white">{r.title}</div><div className="text-xs text-[#91a2ba]">{r.description || r.tag}</div></div><button onClick={() => deleteRoutineBlock(r.id)} className="rounded-lg p-2 text-[#91a2ba] hover:text-[#ff7e83]"><Trash2 className="h-4 w-4" /></button></div>)}</div></section>;
}
