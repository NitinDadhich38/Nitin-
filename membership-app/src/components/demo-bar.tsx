"use client";

import { demoView, resetDemo, setDemoView } from "@/demo/store";
import { DEMO_MODE } from "@/lib/data";

/**
 * The demo banner. It exists only in the demo build: the uploadable build has no
 * demo code in its bundle at all.
 */
export function DemoBar() {
  if (!DEMO_MODE) return null;
  const view = demoView();
  const go = (v: "member" | "staff") => {
    setDemoView(v);
    window.location.href = v === "staff" ? "/admin/approvals/" : "/account/";
  };
  return (
    <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-[12px] text-amber-900">
      <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-2">
        <p>
          <strong>Demo.</strong> Sample data, illustrative only. The real thing needs the database: the member shown
          here does not exist, and nothing on this screen is a claim about anyone.
        </p>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => go("member")}
            className={`h-7 rounded-md px-2.5 text-[11.5px] font-medium ${view === "member" ? "bg-amber-900 text-white" : "border border-amber-400 bg-white"}`}
          >
            Member view
          </button>
          <button
            onClick={() => go("staff")}
            className={`h-7 rounded-md px-2.5 text-[11.5px] font-medium ${view === "staff" ? "bg-amber-900 text-white" : "border border-amber-400 bg-white"}`}
          >
            Admin view
          </button>
          <button
            onClick={() => {
              resetDemo();
              window.location.reload();
            }}
            className="h-7 rounded-md border border-amber-400 bg-white px-2.5 text-[11.5px]"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
