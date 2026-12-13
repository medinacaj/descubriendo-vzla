import { describe, expect, it } from "vitest";
import {
  contributionChannel,
  contributionCopy,
  renderContribution,
} from "../scripts/contribution-page.mjs";

const local = (path: string) => "/guia/" + path;
const google =
  "https://docs.google.com/forms/d/e/1FAIpQLPruebaDeFormulario_1234567890/viewform";
const opn = "https://opnform.com/forms/aportes-de-prueba-123";
const config = (responseUrl: string | null) => ({ responseUrl });

describe("Aportes con un destinatario privado", () => {
  it("sin canal permite copiar y no simula la recepción", () => {
    const channel = contributionChannel(config(null));
    expect(channel).toBeNull();
    const page = renderContribution(local, channel);
    expect(page).toContain("El envío está temporalmente desactivado");
    expect(page).toContain("Copiar borrador");
    expect(page).not.toMatch(
      /(?:href|src|action)="https?:|mailto:|id="contribution-link"/i,
    );
  });

  it.each([
    [google, "Google Forms"],
    [opn, "OpnForm"],
  ])(
    "solo muestra un enlace explícito al formulario de %s",
    (responseUrl, provider) => {
      const channel = contributionChannel(config(responseUrl));
      const page = renderContribution(local, channel);
      const copy = contributionCopy(local, channel);
      expect(page).toContain(provider);
      expect(copy.policy).toContain(provider);
      expect(copy.privacy).toContain(provider);
      expect(copy.description).toContain(provider);
      expect(page.split(responseUrl)).toHaveLength(2);
      expect(page).toContain('href="' + responseUrl + '"');
      expect(page).toContain('rel="noopener noreferrer"');
      expect(page).toContain("Copiar borrador");
      expect(page).not.toMatch(
        /desactivado|mailto:|<iframe|\saction=|github\.com|\?entry\./i,
      );
    },
  );

  it("descarta los parámetros de difusión conocidos y no expone datos adicionales", () => {
    const link = contributionChannel(config(google + "?usp=sf_link"));
    expect(link?.url).toBe(google);
    expect(() =>
      contributionChannel({ responseUrl: google, recipient: "dato privado" }),
    ).toThrow(/responseUrl/);
    expect(() => contributionChannel({})).toThrow(/responseUrl/);
  });

  it.each([
    "",
    " ",
    "mailto:cuenta",
    "http://opnform.com/forms/aportes",
    "https://forms.gle/enlaceSinResolver",
    "https://docs.google.com/forms/d/ejemplo/edit",
    "https://docs.google.com/forms/d/e/ejemplo/viewanalytics",
    "https://opnform.com/forms/create",
    "https://opnform.com/forms/demo/edit",
    "https://opnform.com.ejemplo.invalid/forms/aportes",
    "https://usuario@opnform.com/forms/aportes",
    "https://opnform.com/forms/aportes%40equipo",
    "https://opnform.com/forms/aportes\n",
    google + "?entry.1=dato",
    google + "#responses",
    opn + "?token=privado",
    opn + "/../../forms/enlace",
    opn + '" onclick="test',
    opn + "/preview",
  ])("rechaza rutas no públicas y datos privados (%#)", (value) => {
    expect(() => contributionChannel(config(value))).toThrow(/responseUrl/);
  });
});
