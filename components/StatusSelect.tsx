"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { STATUS_LABELS } from "./StatusBadge";
import type { OfferStatus } from "@/lib/types";

export default function StatusSelect({ id, status }: { id: string; status: OfferStatus }) {
  const router = useRouter();
  const [value, setValue] = useState<OfferStatus>(status);
  const [saving, setSaving] = useState(false);

  async function change(next: OfferStatus) {
    setValue(next);
    setSaving(true);
    try {
      await fetch(`/api/offers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <select value={value} disabled={saving} onChange={(e) => change(e.target.value as OfferStatus)}>
      {(Object.keys(STATUS_LABELS) as OfferStatus[]).map((s) => (
        <option key={s} value={s}>
          {STATUS_LABELS[s]}
        </option>
      ))}
    </select>
  );
}
