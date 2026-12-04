"use client";
import { Button } from "@/components/ui/button";
export default function AdminError({ reset }: { reset: () => void }) { return <div className="space-y-4"><h1 className="text-2xl font-bold">Administration indisponible</h1><p role="alert">Le chargement a échoué. Réessayez dans quelques instants.</p><Button onClick={reset}>Réessayer</Button></div>; }
