import { describe, expect, it } from "vitest";
import {
  isExampleContactEmail, isExampleContactUrl, portraitContactFieldsSchema, portraitContactSnapshot, portraitContactUpdateSchema,
  publicEmailHref, publicPortraitContact, publicTelephoneHref, readPortraitContact,
} from "@/features/portraits/contact";

const now = new Date("2026-12-07T12:00:00Z");

describe("coordonnées publiques des portraits", () => {
  it("garde tous les champs facultatifs", () => {
    expect(portraitContactUpdateSchema.parse({ fields: {}, confirmedPublic: false, expectedVersion: 1 }).fields).toEqual({});
    expect(publicPortraitContact({})).toBeNull();
  });
  it("ne rend visible aucune valeur sans accord, et autorise son retrait", () => {
    const fields = { email: "atelier@example.com", address: "Atelier, Kinshasa" };
    expect(readPortraitContact(portraitContactSnapshot(fields, false, now)).fields).toEqual(fields);
    expect(publicPortraitContact(portraitContactSnapshot(fields, false, now))).toBeNull();
    expect(publicPortraitContact(portraitContactSnapshot(fields, true, now))).toEqual(fields);
    expect(publicPortraitContact(portraitContactSnapshot({}, true, now))).toBeNull();
    expect(publicPortraitContact({ fields, consent: { version: 0, confirmedAt: now.toISOString() } })).toBeNull();
  });
  it("valide les domaines déclarés pour chaque réseau social", () => {
    expect(portraitContactFieldsSchema.safeParse({
      facebook: "https://www.facebook.com/atelier", linkedin: "https://cd.linkedin.com/in/atelier",
      x: "https://twitter.com/atelier", instagram: "https://www.instagram.com/atelier",
      youtube: "https://youtu.be/abcdefghijk", tiktok: "https://www.tiktok.com/@atelier",
      whatsapp: "https://wa.me/243000000000", telegram: "https://t.me/atelier",
      github: "https://github.com/atelier",
    }).success).toBe(true);
    expect(portraitContactFieldsSchema.safeParse({ facebook: "https://example.com/atelier" }).success).toBe(false);
    expect(portraitContactFieldsSchema.safeParse({ linkedin: "https://www.linkedin.example.com/" }).success).toBe(false);
  });
  it("reçoit un site HTTPS et exige le libellé et le lien de l’autre canal", () => {
    expect(portraitContactFieldsSchema.safeParse({
      website: "https://atelier.example.com", otherLabel: "Portfolio", otherUrl: "https://atelier.example.com/portfolio",
    }).success).toBe(true);
    expect(portraitContactFieldsSchema.safeParse({ otherLabel: "Portfolio" }).success).toBe(false);
    expect(portraitContactFieldsSchema.safeParse({ website: "http://atelier.example.com" }).success).toBe(false);
    expect(portraitContactFieldsSchema.safeParse({ website: "https://membre@atelier.example.com" }).success).toBe(false);
  });
  it("contrôle séparément téléphone, e-mail et adresse", () => {
    expect(portraitContactFieldsSchema.safeParse({ email: "atelier@example.com", phone: "+243 900 000 000", address: "Atelier, Kinshasa" }).success).toBe(true);
    expect(portraitContactFieldsSchema.safeParse({ phone: "appeler lundi" }).success).toBe(false);
    expect(portraitContactFieldsSchema.safeParse({ email: "atelier" }).success).toBe(false);
    expect(portraitContactFieldsSchema.safeParse({ address: "a".repeat(241) }).success).toBe(false);
    expect(publicTelephoneHref("+243 (900) 000-000")).toBe("tel:+243900000000");
    expect(publicEmailHref("atelier+prise@example.com")).toBe("mailto:atelier%2Bprise@example.com");
  });
  it("distingue les coordonnées d’exemple des véritables destinations", () => {
    expect(isExampleContactEmail("atelier@example.com")).toBe(true);
    expect(isExampleContactUrl("https://portfolio.example.org/atelier")).toBe(true);
    expect(isExampleContactEmail("atelier@example.com.naleta.cd")).toBe(false);
    expect(isExampleContactUrl("https://example.com.naleta.cd/atelier")).toBe(false);
  });

});
