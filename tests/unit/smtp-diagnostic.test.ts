import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkSmtpAction } from "@/app/admin/parametres/smtp-action";

const mocks = vi.hoisted(() => ({ user: vi.fn(), env: vi.fn(), verify: vi.fn() }));
vi.mock("@/lib/session", () => ({ getSessionUser: mocks.user }));
vi.mock("@/lib/env", () => ({ getEnv: mocks.env }));
vi.mock("@/features/notifications/email", () => ({ verifyMailTransport: mocks.verify }));

describe("diagnostic SMTP sans envoi", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.user.mockResolvedValue({ role: "ADMIN", isActive: true });
    mocks.env.mockReturnValue({});
  });

  it("ne teste pas le serveur en dehors d’une session administrateur", async () => {
    mocks.user.mockResolvedValue({ role: "EDITOR", isActive: true });
    expect(await checkSmtpAction()).toMatchObject({ status: "error" });
    expect(mocks.verify).not.toHaveBeenCalled();
  });

  it("présente l’authentification sans annoncer une réception", async () => {
    mocks.verify.mockResolvedValue("authenticated");
    expect(await checkSmtpAction()).toMatchObject({ status: "success", message: expect.stringContaining("Aucun e-mail") });
  });

  it("distingue un refus du serveur SMTP", async () => {
    mocks.verify.mockResolvedValue("EAUTH/535");
    expect(await checkSmtpAction()).toMatchObject({ status: "error", message: expect.stringContaining("EAUTH/535") });
  });
});
