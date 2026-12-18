"use client";

import { useEffect, useState } from "react";

import { ConfigNotice, ErrorNotice } from "@/components/ui";
import { isConfigured } from "@/lib/config";
import { DEMO_MODE } from "@/lib/data";
import { myMember, myStaff } from "@/lib/data";
import { supabase } from "@/lib/supabase";

/** No server on a static host: send the visitor to the right page by hand. */
export default function Home() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (DEMO_MODE) {
      window.location.replace("/account/");
      return;
    }
    if (!isConfigured()) return;
    (async () => {
      try {
        const { data } = await supabase().auth.getSession();
        if (!data.session) {
          window.location.replace("/sign-in/");
          return;
        }
        if (await myStaff()) {
          window.location.replace("/admin/approvals/");
          return;
        }
        if (await myMember()) {
          window.location.replace("/account/");
          return;
        }
        window.location.replace("/sign-in/");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    })();
  }, []);

  if (!isConfigured()) return <ConfigNotice />;
  if (error) return <ErrorNotice message={error} />;
  return <p className="p-10 text-[13px] text-forest/60">Opening your account…</p>;
}
