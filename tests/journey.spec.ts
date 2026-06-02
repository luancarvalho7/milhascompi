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

async function startPhaseObserver(page: Page) {
  await page.evaluate(() => {
    const stage = document.querySelector(".journey-stage");

    if (!stage) {
      return;
    }

    const phaseLog: string[] = [];
    const pushPhase = () => {
      const currentPhase = stage.getAttribute("data-phase");

      if (currentPhase && phaseLog.at(-1) !== currentPhase) {
        phaseLog.push(currentPhase);
      }
    };

    pushPhase();

    const observer = new MutationObserver(pushPhase);
    observer.observe(stage, { attributes: true, attributeFilter: ["data-phase"] });

    window.__journeyPhaseObserver?.disconnect();
    window.__journeyPhaseObserver = observer;
    window.__journeyPhaseLog = phaseLog;
  });
}

async function getPhaseLog(page: Page) {
  return page.evaluate(() => {
    return window.__journeyPhaseLog ?? [];
  });
}

async function expectNoQuestionBlink(page: Page) {
  const phases = await getPhaseLog(page);

  expect(phases).not.toContain("loading");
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
  await expectNoQuestionBlink(page);
}

async function expectSmoothTransitionThen(page: Page, text: string | RegExp) {
  await expect(page.locator(".journey-stage[data-phase='exiting']")).toBeVisible();
  await expect(page.getByTestId("journey-loader")).toBeVisible();
  await expect(page.getByTestId("journey-progress-bar")).toHaveCount(0);
  await expect(page.locator(".journey-stage[data-phase='entering']")).toBeVisible({ timeout: 4_000 });
  await expect(page.getByText(text)).toBeVisible({ timeout: 4_000 });
  await expect(page.getByTestId("journey-loader")).toBeHidden();
  await expect(page.locator(".journey-stage[data-phase='idle']")).toBeVisible();
}

async function fillBasicRegistration(page: Page) {
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Ana Souza");
  await page.getByRole("textbox", { name: "E-mail" }).fill("ana@lumar.com.br");
  await page.getByRole("textbox", { name: "WhatsApp" }).fill("11987654321");
  await page.getByRole("textbox", { name: "Cidade/Estado" }).fill("Sao Paulo/SP");
  await page.getByRole("textbox", { name: "Idade", exact: true }).fill("34");
}

async function expectControlsBelowOptions(page: Page) {
  const layout = await page.evaluate(() => {
    const optionButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".choice-options .option-button"),
    );
    const controls = document.querySelector<HTMLElement>(".choice-controls");

    if (!optionButtons.length || !controls) {
      return null;
    }

    const lastOption = optionButtons.at(-1);

    if (!lastOption) {
      return null;
    }

    const lastOptionRect = lastOption.getBoundingClientRect();
    const controlsRect = controls.getBoundingClientRect();

    return {
      controlsTop: controlsRect.top,
      lastOptionBottom: lastOptionRect.bottom,
    };
  });

  expect(layout).not.toBeNull();
  expect(layout?.controlsTop ?? 0).toBeGreaterThan((layout?.lastOptionBottom ?? 0) + 8);
}

async function selectChoice(page: Page, buttonName: string | RegExp) {
  await startPhaseObserver(page);
  await page.getByRole("button", { name: buttonName }).click();
}

declare global {
  interface Window {
    __journeyPhaseLog?: string[];
    __journeyPhaseObserver?: MutationObserver;
  }
}

test("requires complete customer registration before showing the credit card question", async ({ page }) => {
  await page.goto("/");

  const advanceButton = page.getByLabel("Avançar para cartão de crédito");

  await expect(page.getByText("1 / 19")).toBeVisible();
  await expect(page.getByText("Dados do cliente")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "E-mail" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "WhatsApp" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Cidade/Estado" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Idade", exact: true })).toBeVisible();
  await expect(advanceButton).toBeDisabled();

  await page.getByRole("textbox", { name: "Nome completo" }).fill("Ana Souza");
  await page.getByRole("textbox", { name: "E-mail" }).fill("ana@lumar.com.br");
  await page.getByRole("textbox", { name: "WhatsApp" }).fill("11987654321");
  await page.getByRole("textbox", { name: "Cidade/Estado" }).fill("Sao Paulo/SP");
  await expect(advanceButton).toBeDisabled();

  await page.getByRole("textbox", { name: "Idade", exact: true }).fill("34");
  await expect(advanceButton).toBeEnabled();
  await startPhaseObserver(page);
  await advanceButton.click();

  await expectQuestionTransitionThen(page, "1 / 19", "2 / 19");
  await expect(page.getByText("2 / 19")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sim" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Não" })).toBeVisible();
});

test("renders the journey with scroll-safe controls, last-trip questions, and webhook submission", async ({ page }) => {
  let webhookPayload: Record<string, unknown> | null = null;

  await page.route("**/api/journey", async (route) => {
    webhookPayload = route.request().postDataJSON() as Record<string, unknown>;

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    });
  });

  await page.goto("/");

  await expect(page.locator("main[data-journey='lumar-advisory']")).toBeVisible();
  await expect(page.locator(".phone-frame")).toHaveCount(0);
  await expect(page.locator(".status-bar")).toHaveCount(0);
  await expect(page.getByText("1 / 19")).toBeVisible();
  await expect(page.getByText("Dados do cliente")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "01-cadastro.png");

  await fillBasicRegistration(page);
  await startPhaseObserver(page);
  await page.getByLabel("Avançar para cartão de crédito").click();

  await expectQuestionTransitionThen(page, "1 / 19", "2 / 19");
  await expect(page.getByRole("heading", { name: /Você possui cartão de crédito/i })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "02-cartao-credito.png");

  await selectChoice(page, "Sim");
  await expectQuestionTransitionThen(page, "2 / 19", "3 / 19", true);
  await expect(page.getByRole("heading", { name: /Seu cartão acumula pontos\/milhas/i })).toBeVisible();

  await selectChoice(page, "Não sei");
  await expectQuestionTransitionThen(page, "3 / 19", "4 / 19");
  await expect(page.getByRole("heading", { name: /Já utilizou milhas para viajar/i })).toBeVisible();

  await selectChoice(page, "Não");
  await expectQuestionTransitionThen(page, "4 / 19", "5 / 19");
  await expect(page.getByRole("heading", { name: /Com que frequência você viaja/i })).toBeVisible();

  await selectChoice(page, /2(?:-|–)3x por ano/);
  await expectQuestionTransitionThen(page, "5 / 19", "6 / 19");
  await expect(page.getByRole("heading", { name: /Qual classe costuma viajar/i })).toBeVisible();

  await selectChoice(page, "Executiva");
  await expectQuestionTransitionThen(page, "6 / 19", "7 / 19");
  await expect(page.getByRole("heading", { name: /Suas datas são/i })).toBeVisible();

  await selectChoice(page, "Tenho alguns dias de flexibilidade");
  await expectQuestionTransitionThen(page, "7 / 19", "8 / 19");
  await expect(page.getByText("Perfil de Hospedagem")).toBeVisible();
  await expect(page.getByRole("heading", { name: /O que é mais importante na escolha do hotel/i })).toBeVisible();
  await expectControlsBelowOptions(page);
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "08-hospedagem-scroll-safe.png");

  await page.getByLabel("Avançar para decisão da viagem").scrollIntoViewIfNeeded();
  await expect(page.getByLabel("Avançar para decisão da viagem")).toBeVisible();
  await selectChoice(page, "Café da manhã");
  await expectQuestionTransitionThen(page, "8 / 19", "9 / 19");
  await expect(page.getByRole("heading", { name: /Você é a única pessoa responsável pela decisão da viagem/i })).toBeVisible();

  await selectChoice(page, "Não, preciso alinhar com outras pessoas");
  await expectQuestionTransitionThen(page, "9 / 19", "10 / 19");
  await expect(page.getByRole("heading", { name: /O que mais te impede hoje de viajar mais/i })).toBeVisible();

  await selectChoice(page, "Falta de planejamento");
  await expectQuestionTransitionThen(page, "10 / 19", "11 / 19");
  await expect(page.getByRole("heading", { name: /Qual foi o destino da sua última viagem/i })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Destino" })).toBeVisible();
  await saveScreen(page, "11-destino.png");

  await page.getByRole("textbox", { name: "Destino" }).fill("Orlando, EUA");
  await startPhaseObserver(page);
  await page.getByLabel("Avançar para mês da viagem").click();
  await expectQuestionTransitionThen(page, "11 / 19", "12 / 19");
  await expect(page.getByRole("heading", { name: /Em que mês\/ano foi essa viagem/i })).toBeVisible();

  await page.getByRole("textbox", { name: "Mês da viagem" }).fill("Julho/2024");
  await startPhaseObserver(page);
  await page.getByLabel("Avançar para adultos").click();
  await expectQuestionTransitionThen(page, "12 / 19", "13 / 19");
  await expect(page.getByRole("heading", { name: /Quantos adultos viajaram/i })).toBeVisible();

  await selectChoice(page, "2 adultos");
  await expectQuestionTransitionThen(page, "13 / 19", "14 / 19");
  await expect(page.getByRole("heading", { name: /Quantas crianças viajaram/i })).toBeVisible();

  await selectChoice(page, "2 crianças");
  await expectQuestionTransitionThen(page, "14 / 19", "15 / 19");
  await expect(page.getByRole("heading", { name: /Quanto você pagou no total/i })).toBeVisible();

  await page.getByRole("textbox", { name: "Valor total pago" }).fill("18420");
  await startPhaseObserver(page);
  await page.getByLabel("Avançar para duração da viagem").click();
  await expectQuestionTransitionThen(page, "15 / 19", "16 / 19");
  await expect(page.getByRole("heading", { name: /Quantos dias durou a viagem/i })).toBeVisible();

  await page.getByRole("textbox", { name: "Duração da viagem" }).fill("10");
  await startPhaseObserver(page);
  await page.getByLabel("Avançar para custos incluídos").click();
  await expectQuestionTransitionThen(page, "16 / 19", "17 / 19");
  await expect(page.getByRole("heading", { name: /O que estava incluído nesse valor/i })).toBeVisible();
  await expectControlsBelowOptions(page);

  await page.getByRole("button", { name: "Passagem" }).click();
  await page.getByRole("button", { name: "Hotel" }).click();
  await page.getByRole("button", { name: "Ingressos" }).click();
  await startPhaseObserver(page);
  await page.getByLabel("Avançar para resultado").click();

  await expectSmoothTransitionThen(page, "18 / 19");
  await expect(webhookPayload).not.toBeNull();
  await expect(page.getByText("18 / 19")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Sua viagem para/i })).toBeVisible();
  await expect(page.getByText("Orlando", { exact: true })).toBeVisible();
  await expect(page.getByText("Julho/2024")).toBeVisible();
  await expect(page.getByText("2 adultos + 2 crianças")).toBeVisible();
  await expect(page.getByText("R$ 18.420")).toBeVisible();
  await saveScreen(page, "18-resultado-dinamico.png");

  expect(webhookPayload).toMatchObject({
    registration: {
      fullName: "Ana Souza",
      email: "ana@lumar.com.br",
      whatsapp: "(11) 98765-4321",
      cityState: "Sao Paulo/SP",
      age: 34,
    },
    questionnaire: {
      hasCreditCard: "Sim",
      cardAccumulatesMiles: "Não sei",
      usedMilesToTravel: "Não",
      travelFrequency: "2–3x por ano",
      travelClass: "Executiva",
      dateFlexibility: "Tenho alguns dias de flexibilidade",
      hotelPriority: "Café da manhã",
      soloDecision: "Não, preciso alinhar com outras pessoas",
      travelBlocker: "Falta de planejamento",
    },
    lastTrip: {
      destination: "Orlando, EUA",
      travel_month: "Julho/2024",
      adults: 2,
      children: 2,
      total_paid: 18420,
      trip_duration_days: 10,
      main_costs_included: ["passagem", "hotel", "ingressos"],
    },
  });

  await startPhaseObserver(page);
  await page.getByRole("button", { name: /Continuar meu diagnóstico/ }).click();

  await expectSmoothTransitionThen(page, "19 / 19");
  await expect(page.getByText("19 / 19")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Nós gerimos sua/i })).toBeVisible();
  await expect(page.getByLabel("Jornada protegida")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await saveScreen(page, "19-final.png");
});