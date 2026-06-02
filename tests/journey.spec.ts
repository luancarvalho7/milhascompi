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
  await expect(page.getByText(previousText).first()).toBeVisible();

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
  await expect(page.getByText(nextText).first()).toBeVisible({ timeout: 2_000 });
  await expect(page.getByTestId("journey-progress-bar")).toBeHidden();
  await expect(page.locator(".journey-stage[data-phase='idle']")).toBeVisible();
}

test("starts with name and cpf and inserts a dream trip details step", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("textbox", { name: "Nome" })).toBeVisible();
  await page.getByRole("textbox", { name: "Nome" }).fill("Ana Souza");
  await page.getByLabel("Avançar para CPF").click();

  await expectQuestionTransitionThen(page, "Nome", "CPF");
  await expect(page.getByRole("textbox", { name: "CPF" })).toBeVisible();

  await page.getByRole("textbox", { name: "CPF" }).fill("12345678901");
  await page.getByLabel("Avançar para gastos mensais").click();

  await expectQuestionTransitionThen(page, "CPF", /Quanto você gasta/);
  await page.getByRole("button", { name: "R$30k+" }).click();
  await expectQuestionTransitionThen(page, "Quanto você gasta", /Você concentra seus/);

  await page.getByRole("button", { name: "Sim" }).click();
  await expectQuestionTransitionThen(page, "Você concentra seus", /O que você gostaria/);

  await page.getByRole("button", { name: /Economizar/ }).click();
  await expectQuestionTransitionThen(page, "O que você gostaria", /Quem costuma embarcar/);

  await page.getByRole("button", { name: /Com a família/ }).click();
  await expectQuestionTransitionThen(page, "Quem costuma embarcar", /Qual viagem você quer/);

  await page.getByRole("button", { name: /Viagem dos sonhos/ }).click();
  await expect(page.locator(".journey-stage[data-phase='exiting']")).toBeVisible();
  await expect(page.getByTestId("journey-loader")).toHaveCount(0);
  await expect(page.getByTestId("journey-progress-bar")).toBeVisible();
  await expect(page.getByText("Qual viagem você quer").first()).toBeVisible();
  await expect(page.locator(".journey-stage[data-phase='entering']")).toBeVisible({ timeout: 2_000 });
  await expect(page.getByRole("textbox", { name: /Viagem dos sonhos/i })).toBeVisible();
  await expect(page.getByTestId("journey-progress-bar")).toBeHidden();
  await expect(page.locator(".journey-stage[data-phase='idle']")).toBeVisible();
  await expect(page.getByText("Como você usa seus cartões")).toHaveCount(0);

  await page.getByRole("textbox", { name: /Viagem dos sonhos/i }).fill("Japão na primavera");
  await page.getByLabel("Avançar para cartões").click();

  await expectQuestionTransitionThen(page, /Viagem dos sonhos/i, /Como você usa seus cartões/);
});

test("renders the complete thirteen-screen Lumar mobile journey without the dream step", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("main[data-journey='lumar-advisory']")).toBeVisible();
  await expect(page.locator(".phone-frame")).toHaveCount(0);
  await expect(page.locator(".status-bar")).toHaveCount(0);
  await expect(page.getByText("1 / 13")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Nome" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "01-nome.png");

  await page.getByRole("textbox", { name: "Nome" }).fill("Ana Souza");
  await page.getByLabel("Avançar para CPF").click();
  await expectQuestionTransitionThen(page, "Nome", "CPF");
  await expect(page.getByText("2 / 13")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "CPF" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "02-cpf.png");

  await page.getByRole("textbox", { name: "CPF" }).fill("12345678901");
  await page.getByLabel("Avançar para gastos mensais").click();
  await expectQuestionTransitionThen(page, "CPF", "3 / 13");
  await expect(page.getByText("Quanto você gasta")).toBeVisible();
  await expect(page.getByRole("button", { name: "Até R$5k" })).toBeVisible();
  await expect(page.getByRole("button", { name: "R$30k+" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "03-gastos.png");

  await page.getByRole("button", { name: "R$30k+" }).click();
  await expectQuestionTransitionThen(page, "Quanto você gasta", "4 / 13", true);
  await expect(page.getByText("Você concentra seus")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sim" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mais ou menos" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "04-cartao.png");

  await page.getByRole("button", { name: "Sim" }).click();
  await expectQuestionTransitionThen(page, "Você concentra seus", "5 / 13");
  await expect(page.getByText("O que você gostaria")).toBeVisible();
  await expect(page.getByRole("button", { name: /Viajar mais/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Viajar com a família/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "05-objetivo.png");

  await page.getByRole("button", { name: /Economizar/ }).click();
  await expectQuestionTransitionThen(page, "O que você gostaria", "6 / 13");
  await expect(page.getByText("6 / 13")).toBeVisible();
  await expect(page.getByText("Quem costuma embarcar")).toBeVisible();
  await expect(page.getByRole("button", { name: /Com a família/ })).toBeVisible();
  await expect(page.locator(".prompt-panel")).toHaveCount(0);
  await expect(page.getByText("Tem filhos\? Se sim, qual a idade deles\?")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "06-perfil.png");

  await page.getByRole("button", { name: /Com a família/ }).click();
  await expectQuestionTransitionThen(page, "Quem costuma embarcar", "7 / 13");
  await expect(page.getByText("Qual viagem você quer")).toBeVisible();
  await expect(page.getByRole("button", { name: /Viagem dos sonhos/ })).toBeVisible();
  await expect(page.getByText("Qual foi sua última viagem e como você comprou as passagens\?")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "07-viagem.png");

  await page.getByRole("button", { name: /Mais conforto/ }).click();
  await expectQuestionTransitionThen(page, "Qual viagem você quer", "8 / 13");
  await expect(page.getByText("Como você usa seus cartões")).toBeVisible();
  await expect(page.getByRole("button", { name: /Tenho um principal/ })).toBeVisible();
  await expect(page.getByRole("textbox", { name: /Viagem dos sonhos/i })).toHaveCount(0);
  await expect(page.getByText("Já recebeu alguma oferta de upgrade de cartão")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "08-cartoes.png");

  await page.getByRole("button", { name: /Tenho um principal/ }).click();
  await expectQuestionTransitionThen(page, "Como você usa seus cartões", "9 / 13");
  await expect(page.getByText("Como é seu relacionamento bancário")).toBeVisible();
  await expect(page.getByRole("button", { name: /Tenho assessoria/ })).toBeVisible();
  await expect(page.getByText("Já foi orientado por alguém sobre milhas")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "09-bancos.png");

  await page.getByRole("button", { name: /Tenho assessoria/ }).click();
  await expectQuestionTransitionThen(page, "Como é seu relacionamento bancário", "10 / 13");
  await expect(page.getByText("Como o dinheiro gira")).toBeVisible();
  await expect(page.getByRole("button", { name: /Crédito \+ Pix/ })).toBeVisible();
  await expect(page.getByText("Tem despesas grandes recorrentes")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "10-comportamento.png");

  await page.getByRole("button", { name: /Crédito \+ Pix/ }).click();
  await expectQuestionTransitionThen(page, "Como o dinheiro gira", "11 / 13");
  await expect(page.getByText("Qual é sua experiência com milhas")).toBeVisible();
  await expect(page.getByRole("button", { name: /Acumulo e perco/ })).toBeVisible();
  await expect(page.getByText("Você já acumulou milhas antes\? Chegou a usar ou acabou perdendo\?")) .toHaveCount(0);
  await expect(page.getByText(/vamos mapear/i)).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "11-milhas.png");

  await page.getByRole("button", { name: /Acumulo e perco/ }).click();
  await expectQuestionTransitionThen(page, "Qual é sua experiência com milhas", "12 / 13");
  await expect(page.getByText("Sua viagem para")).toBeVisible();
  await expect(page.getByText("Orlando", { exact: true })).toBeVisible();
  await expect(page.getByText("R$ 18.420")).toBeVisible();
  await expect(page.getByText("R$ 7.040")).toBeVisible();
  await expect(page.getByText("R$ 11.380")).toBeVisible();
  await expect(page.getByRole("button", { name: /Continuar meu diagnóstico/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "12-resultado.png");

  await page.getByRole("button", { name: /Continuar meu diagnóstico/ }).click();
  await expectSmoothTransitionThen(page, "13 / 13");
  await expect(page.getByText("13 / 13")).toBeVisible();
  await expect(page.getByText("Nós gerimos sua")).toBeVisible();
  await expect(page.getByText("para você.")).toBeVisible();
  await expect(page.getByText("Estratégia de cartões e bancos")).toBeVisible();
  await expect(page.getByText("Suporte especializado")).toBeVisible();
  await expect(page.getByLabel("Jornada protegida")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "13-final.png");
});