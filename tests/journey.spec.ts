import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const screenshotDir = path.join(process.cwd(), "test-results", "journey");

async function saveScreen(page: Page, name: string) {
  await fs.mkdir(screenshotDir, { recursive: true });
  await page.screenshot({ path: path.join(screenshotDir, name), fullPage: true });
}

async function expectNoHorizontalOverflow(page: Page) {
  const hasNoOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );

  expect(hasNoOverflow).toBe(true);
}

async function expectSmoothTransitionThen(page: Page, text: string | RegExp) {
  await expect(page.locator(".journey-stage[data-phase='exiting']")).toBeVisible();
  await expect(page.getByTestId("journey-loader")).toBeVisible();
  await expect(page.getByTestId("journey-progress-bar")).toHaveCount(0);
  await expect(page.locator(".journey-stage[data-phase='entering']")).toBeVisible({ timeout: 2_000 });
  await expect(page.getByText(text)).toBeVisible({ timeout: 2_000 });
  await expect(page.getByTestId("journey-loader")).toBeHidden();
  await expect(page.locator(".journey-stage[data-phase='idle']")).toBeVisible();
}

async function expectQuestionTransitionThen(
  page: Page,
  previousText: string | RegExp,
  nextText: string | RegExp,
  verifyAnimation = false,
) {
  await expect(page.locator(".journey-stage[data-phase='exiting']")).toBeVisible();
  await expect(page.getByTestId("journey-loader")).toHaveCount(0);
  await expect(page.getByTestId("journey-progress-bar")).toBeVisible();
  await expect(page.getByText(previousText)).toBeVisible();

  if (verifyAnimation) {
    const initialProgressWidth = await page.locator(".journey-progress-fill").evaluate((element) => {
      return element.getBoundingClientRect().width;
    });

    await expect.poll(
      async () => {
        return page.locator(".journey-progress-fill").evaluate((element) => {
          return element.getBoundingClientRect().width;
        });
      },
      {
        timeout: 140,
        intervals: [20, 25, 30, 30, 35],
      },
    ).toBeGreaterThan(initialProgressWidth + 8);
  }

  await expect(page.locator(".journey-stage[data-phase='entering']")).toBeVisible({ timeout: 2_000 });
  await expect(page.getByText(nextText)).toBeVisible({ timeout: 2_000 });
  await expect(page.getByTestId("journey-progress-bar")).toBeHidden();
  await expect(page.locator(".journey-stage[data-phase='idle']")).toBeVisible();
}

test("renders the complete twelve-screen Lumar mobile journey", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("main[data-journey='lumar-advisory']")).toBeVisible();
  await expect(page.locator(".phone-frame")).toHaveCount(0);
  await expect(page.locator(".status-bar")).toHaveCount(0);
  await expect(page.getByText("1 / 12")).toBeVisible();
  await expect(page.getByText("LUMAR").first()).toBeVisible();
  await expect(page.getByText("Você pode estar")).toBeVisible();
  await expect(page.getByText("desperdiçando")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "01-intro.png");

  await page.getByLabel("Avançar para tela 2").click();
  await expect(page.getByText("Você pode estar")).toBeVisible();
  await expectSmoothTransitionThen(page, "2 / 12");
  await expect(page.getByText("Quanto você gasta")).toBeVisible();
  await expect(page.getByRole("button", { name: "Até R$5k" })).toBeVisible();
  await expect(page.getByRole("button", { name: "R$30k+" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "02-gastos.png");

  await page.getByRole("button", { name: "R$30k+" }).click();
  await expectQuestionTransitionThen(page, "Quanto você gasta", "3 / 12", true);
  await expect(page.getByText("Você concentra seus")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sim" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mais ou menos" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "03-cartao.png");

  await page.getByRole("button", { name: "Sim" }).click();
  await expectQuestionTransitionThen(page, "Você concentra seus", "4 / 12");
  await expect(page.getByText("O que você gostaria")).toBeVisible();
  await expect(page.getByRole("button", { name: /Viajar mais/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Viajar com a família/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "04-objetivo.png");

  await page.getByRole("button", { name: /Economizar/ }).click();
  await expectQuestionTransitionThen(page, "O que você gostaria", "5 / 12");
  await expect(page.getByText("5 / 12")).toBeVisible();
  await expect(page.getByText("Quem costuma embarcar")).toBeVisible();
  await expect(page.getByRole("button", { name: /Com a família/ })).toBeVisible();
  await expect(page.locator(".prompt-panel")).toHaveCount(0);
  await expect(page.getByText("Tem filhos\? Se sim, qual a idade deles\?")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "05-perfil.png");

  await page.getByRole("button", { name: /Com a família/ }).click();
  await expectQuestionTransitionThen(page, "Quem costuma embarcar", "6 / 12");
  await expect(page.getByText("Qual viagem você quer")).toBeVisible();
  await expect(page.getByRole("button", { name: /Destino dos sonhos/ })).toBeVisible();
  await expect(page.getByText("Qual foi sua última viagem e como você comprou as passagens\?")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "06-viagem.png");

  await page.getByRole("button", { name: /Destino dos sonhos/ }).click();
  await expectQuestionTransitionThen(page, "Qual viagem você quer", "7 / 12");
  await expect(page.getByText("Como você usa seus cartões")).toBeVisible();
  await expect(page.getByRole("button", { name: /Tenho um principal/ })).toBeVisible();
  await expect(page.getByText("Já recebeu alguma oferta de upgrade de cartão")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "07-cartoes.png");

  await page.getByRole("button", { name: /Tenho um principal/ }).click();
  await expectQuestionTransitionThen(page, "Como você usa seus cartões", "8 / 12");
  await expect(page.getByText("Como é seu relacionamento bancário")).toBeVisible();
  await expect(page.getByRole("button", { name: /Tenho assessoria/ })).toBeVisible();
  await expect(page.getByText("Já foi orientado por alguém sobre milhas")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "08-bancos.png");

  await page.getByRole("button", { name: /Tenho assessoria/ }).click();
  await expectQuestionTransitionThen(page, "Como é seu relacionamento bancário", "9 / 12");
  await expect(page.getByText("Como o dinheiro gira")).toBeVisible();
  await expect(page.getByRole("button", { name: /Crédito \+ Pix/ })).toBeVisible();
  await expect(page.getByText("Tem despesas grandes recorrentes")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "09-comportamento.png");

  await page.getByRole("button", { name: /Crédito \+ Pix/ }).click();
  await expectQuestionTransitionThen(page, "Como o dinheiro gira", "10 / 12");
  await expect(page.getByText("Qual é sua experiência com milhas")).toBeVisible();
  await expect(page.getByRole("button", { name: /Acumulo e perco/ })).toBeVisible();
  await expect(page.getByText("Você já acumulou milhas antes\? Chegou a usar ou acabou perdendo\?")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "10-milhas.png");

  await page.getByRole("button", { name: /Acumulo e perco/ }).click();
  await expectQuestionTransitionThen(page, "Qual é sua experiência com milhas", "11 / 12");
  await expect(page.getByText("Sua viagem para")).toBeVisible();
  await expect(page.getByText("Orlando", { exact: true })).toBeVisible();
  await expect(page.getByText("R$ 18.420")).toBeVisible();
  await expect(page.getByText("R$ 7.040")).toBeVisible();
  await expect(page.getByText("R$ 11.380")).toBeVisible();
  await expect(page.getByRole("button", { name: /Continuar meu diagnóstico/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "11-resultado.png");

  await page.getByRole("button", { name: /Continuar meu diagnóstico/ }).click();
  await expectSmoothTransitionThen(page, "12 / 12");
  await expect(page.getByText("12 / 12")).toBeVisible();
  await expect(page.getByText("Nós gerimos sua")).toBeVisible();
  await expect(page.getByText("para você.")).toBeVisible();
  await expect(page.getByText("Estratégia de cartões e bancos")).toBeVisible();
  await expect(page.getByText("Suporte especializado")).toBeVisible();
  await expect(page.getByLabel("Jornada protegida")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "12-final.png");
});