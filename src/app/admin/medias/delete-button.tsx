"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deleteMediaAction } from "@/features/media/actions";

/** Supprime un média inutilisé (admin uniquement, avec confirmation). */
export function DeleteMediaButton({ id }: { id: string }): React.JSX.Element {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onConfirm(): Promise<void> {
    setPending(true);
    try {
      const result = await deleteMediaAction(id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Média supprimé");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size="sm" disabled={pending}>
          Supprimer
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer ce média ?</AlertDialogTitle>
          <AlertDialogDescription>
            Le fichier sera définitivement effacé. Les médias référencés par un contenu
            ne peuvent pas être supprimés.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={() => void onConfirm()}>Supprimer</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
