"use client";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
export function FilterSelect({ name, label, value, options }: { name: string; label: string; value?: string; options: { value: string; label: string }[] }) {
  const [selected, setSelected] = useState(value || "all");
  return <div className="min-w-40 space-y-2"><Label htmlFor={`filter-${name}`}>{label}</Label><input type="hidden" name={name} value={selected === "all" ? "" : selected} /><Select value={selected} onValueChange={setSelected}><SelectTrigger id={`filter-${name}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tous</SelectItem>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
