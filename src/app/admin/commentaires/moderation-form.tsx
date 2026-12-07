"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { moderateCommentAction } from "@/features/comments/actions";

type Status = "PENDING" | "APPROVED" | "REJECTED";

export function ModerationForm({ id, status }: { id: string; status: Status }) {
  const [state, action, pending] = useActionState<Awaited<ReturnType<typeof moderateCommentAction>>, FormData>(
    async (previous: Awaited<ReturnType<typeof moderateCommentAction>>, form: FormData) => {
      const result = await moderateCommentAction(id, status, previous, form);
      if (result.status === "success") toast.success(result.message);
      return result;
    },
    { status: "idle", message: "" },
  );

  return (
    <form action={action} className="mt-4 grid gap-2" aria-label="Modérer le commentaire">
      <div className="flex flex-wrap gap-2">
        {status !== "APPROVED" && <Button type="submit" size="sm" name="decision" value="APPROVED" disabled={pending}>Approuver et publier</Button>}
        {status !== "REJECTED" && <Button type="submit" size="sm" variant="outline" name="decision" value="REJECTED" disabled={pending}>
          {status === "APPROVED" ? "Masquer" : "Refuser"}
        </Button>}
      </div>
      {state.message && <p className={state.status === "error" ? "text-sm text-destructive" : "text-sm"} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
    </form>
  );
}
