import { describe, expect, it } from "vitest";
import { getEditorialTeamPresentation, getPublicEditorialTeam } from "@/lib/editorial-team";

describe("équipe institutionnelle", () => {
  it("montre cinq fiches distinctes uniquement dans l’aperçu staging", () => {
    const staging = getEditorialTeamPresentation("staging");
    expect(staging.isPreview).toBe(true);
    expect(staging.members).toHaveLength(5);
    expect(new Set(staging.members.map((member) => member.photo)).size).toBe(5);
    expect(staging.members.every((member) => !member.approvedForPublication && !!member.location)).toBe(true);
    for (const environment of ["production", "development", "test"]) {
      expect(getEditorialTeamPresentation(environment)).toEqual({ members: getPublicEditorialTeam(), isPreview: false });
    }
  });
});
