"use client";

import {
  Armchair,
  ArrowDown,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CircleUserRound,
  CreditCard,
  Headphones,
  LockKeyhole,
  MapPin,
  Plane,
  Route,
  Sparkles,
  Sprout,
  UserRoundCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";
import { useRef, useState, type ComponentType, type ReactNode } from "react";

type TransitionPhase = "idle" | "pressing" | "exiting" | "loading" | "entering";
type LoaderKind = "centered" | "topbar";

type JourneyIcon = ComponentType<{ size?: number; strokeWidth?: number }>;

type JourneyOption = {
  label: string;
  icon: JourneyIcon;
};

type JourneyAnswerKey =
  | "fullName"
  | "cpf"
  | "monthlySpending"
  | "cardConcentration"
  | "travelGoal"
  | "travelCompanion"
  | "idealTrip"
  | "dreamTripDetails"
  | "currentCards"
  | "bankRelationship"
  | "spendingBehavior"
  | "milesExperience";

type FocusScreenConfig = {
  id: JourneyAnswerKey;
  titleLines: string[];
  options: JourneyOption[];
  prompts: string[];
  nextLabel: string;
};

const spendingOptions = ["Até R$5k", "R$5k - R$15k", "R$15k - R$30k", "R$30k+"];
const cardOptions = ["Sim", "Não", "Mais ou menos"];
const dreamTripOptionLabel = "Viagem dos sonhos";
const transitionTiming = {
  press: 90,
  exit: 260,
  load: 300,
  enter: 450,
};

const goalOptions: JourneyOption[] = [
  { label: "Viajar mais", icon: Plane },
  { label: "Voar melhor", icon: Armchair },
  { label: "Economizar", icon: WalletCards },
  { label: "Viajar com a família", icon: UsersRound },
];

const serviceItems: JourneyOption[] = [
  { label: "Estratégia de cartões e bancos", icon: CreditCard },
  { label: "Gestão e multiplicação de pontos", icon: Sprout },
  { label: "Emissões e upgrades", icon: Route },
  { label: "Planejamento de viagens", icon: BriefcaseBusiness },
  { label: "Acompanhamento contínuo", icon: Headphones },
  { label: "Suporte especializado", icon: CircleUserRound },
];

const focusScreenConfigs: FocusScreenConfig[] = [
  {
    id: "travelCompanion",
    titleLines: ["Quem costuma embarcar", "com você?"],
    options: [
      { label: "Sozinho", icon: CircleUserRound },
      { label: "Em casal", icon: UserRoundCheck },
      { label: "Com a família", icon: UsersRound },
      { label: "Depende da viagem", icon: CalendarDays },
    ],
    prompts: [
      "Você costuma viajar sozinho, em casal ou com família?",
      "Se for família, quantas pessoas normalmente viajam com você?",
      "Tem filhos? Se sim, qual a idade deles?",
      "Você costuma viajar em datas específicas, como férias escolares ou feriados?",
    ],
    nextLabel: "Avançar para objetivo de viagem",
  },
  {
    id: "idealTrip",
    titleLines: ["Qual viagem você quer", "destravar agora?"],
    options: [
      { label: "Próxima viagem ideal", icon: MapPin },
      { label: "Viajar mais vezes", icon: Plane },
      { label: "Mais conforto", icon: Armchair },
      { label: dreamTripOptionLabel, icon: Sparkles },
    ],
    prompts: [
      "Qual foi sua última viagem e como você comprou as passagens?",
      "Qual seria sua próxima viagem ideal hoje?",
      "Prefere viajar mais vezes ou fazer viagens mais luxuosas?",
      "Já pensou em voar de executiva ou primeira classe?",
      "Tem algum destino dos sonhos que ainda não realizou?",
    ],
    nextLabel: "Avançar para cartões",
  },
  {
    id: "currentCards",
    titleLines: ["Como você usa seus cartões", "hoje?"],
    options: [
      { label: "Tenho um principal", icon: CreditCard },
      { label: "Uso vários cartões", icon: WalletCards },
      { label: "Gero poucos pontos", icon: Route },
      { label: "Recebo ofertas premium", icon: Sparkles },
    ],
    prompts: [
      "Quais cartões de crédito você usa hoje?",
      "Você concentra seus gastos em um cartão principal ou usa vários?",
      "Sabe quantos pontos ou milhas gera por mês aproximadamente?",
      "Já recebeu alguma oferta de upgrade de cartão, como Black ou Infinite?",
    ],
    nextLabel: "Avançar para bancos",
  },
  {
    id: "bankRelationship",
    titleLines: ["Como é seu relacionamento", "bancário"],
    options: [
      { label: "Bancos tradicionais", icon: BriefcaseBusiness },
      { label: "Tenho gerente", icon: CircleUserRound },
      { label: "Tenho assessoria", icon: Headphones },
      { label: "Faço tudo sozinho", icon: UserRoundCheck },
    ],
    prompts: [
      "Com quais bancos você tem relacionamento hoje?",
      "Possui gerente ou assessoria, como personal ou private?",
      "Já foi orientado por alguém sobre milhas ou sempre fez por conta?",
    ],
    nextLabel: "Avançar para comportamento",
  },
  {
    id: "spendingBehavior",
    titleLines: ["Como o dinheiro gira", "no seu dia a dia?"],
    options: [
      { label: "Quase tudo no crédito", icon: CreditCard },
      { label: "Crédito + Pix", icon: WalletCards },
      { label: "Uso bastante débito", icon: CalendarDays },
      { label: "Despesas recorrentes altas", icon: BriefcaseBusiness },
    ],
    prompts: [
      "Em média, quanto você gasta no cartão por mês?",
      "Você costuma pagar tudo no crédito ou mistura com débito e Pix?",
      "Tem despesas grandes recorrentes, como escola, empresa ou viagens?",
    ],
    nextLabel: "Avançar para milhas",
  },
  {
    id: "milesExperience",
    titleLines: ["Qual é sua experiência", "com milhas"],
    options: [
      { label: "Nunca acumulei", icon: CircleUserRound },
      { label: "Acumulo e uso", icon: Plane },
      { label: "Acumulo e perco", icon: Route },
      { label: "Já emiti boas viagens", icon: Sparkles },
    ],
    prompts: [
      "Você já acumulou milhas antes? Chegou a usar ou acabou perdendo?",
    ],
    nextLabel: "Avançar para resultado",
  },
];

function formatCpf(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (digits.length <= 3) {
    return digits;
  }

  if (digits.length <= 6) {
    return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  }

  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }

  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function hasCompletedCpf(value?: string) {
  return value?.replace(/\D/g, "").length === 11;
}

function StepCounter({
  currentStep,
  totalSteps,
}: {
  currentStep: number;
  totalSteps: number;
}) {
  return <p className="step-counter">{currentStep} / {totalSteps}</p>;
}

function BrandLogo() {
  return (
    <div className="brand-logo" aria-label="Lumar Advisory">
      <span>LUMAR</span>
      <small>ADVISORY</small>
    </div>
  );
}

function ProgressDots({
  activeIndex,
  total,
}: {
  activeIndex: number;
  total: number;
}) {
  return (
    <div className="progress-dots" aria-hidden="true">
      {Array.from({ length: total }).map((_, index) => (
        <span className={index === activeIndex ? "is-active" : undefined} key={index} />
      ))}
    </div>
  );
}

function RoundNextButton({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className="round-next"
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      <ArrowRight size={34} strokeWidth={1.8} />
    </button>
  );
}

function OptionButton({
  children,
  onClick,
  selected = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  selected?: boolean;
}) {
  return (
    <button
      className="option-button"
      type="button"
      onClick={onClick}
      data-selected={selected || undefined}
      aria-pressed={selected}
    >
      {children}
    </button>
  );
}

function JourneyLoader() {
  return (
    <div className="journey-loader" data-testid="journey-loader" aria-hidden="true">
      <div className="loader-aura">
        <span className="loader-orbit" />
        <div className="loader-brand">
          <span>LUMAR</span>
          <small>ADVISORY</small>
        </div>
        <span className="loader-line" />
      </div>
    </div>
  );
}

function JourneyProgressBar({ progress }: { progress: number }) {
  return (
    <div
      className="journey-progress-bar"
      data-testid="journey-progress-bar"
      aria-hidden="true"
      style={{
        left: 18,
        pointerEvents: "none",
        position: "absolute",
        right: 18,
        top: 18,
        zIndex: 11,
      }}
    >
      <span
        className="journey-progress-track"
        style={{
          background: "rgba(249, 239, 224, 0.08)",
          borderRadius: 999,
          display: "block",
          height: 5,
          overflow: "hidden",
          position: "relative",
          width: "100%",
        }}
      >
        <span
          className="journey-progress-fill"
          style={{
            background:
              "linear-gradient(90deg, rgba(246, 204, 122, 0.85), rgba(234, 184, 102, 1) 45%, rgba(255, 226, 164, 0.96))",
            borderRadius: 999,
            boxShadow: "0 0 20px rgba(234, 184, 102, 0.35)",
            height: "100%",
            left: 0,
            maxWidth: "94%",
            position: "absolute",
            top: 0,
            width: `${progress}%`,
          }}
        />
      </span>
    </div>
  );
}

function CreditCardVisual() {
  return (
    <div className="credit-card-visual" aria-hidden="true">
      <span className="card-brand">LUMAR</span>
      <span className="card-subbrand">ADVISORY</span>
      <span className="card-chip" />
      <span className="card-orbit card-orbit-one" />
      <span className="card-orbit card-orbit-two" />
    </div>
  );
}

function TextEntryScreen({
  currentStep,
  totalSteps,
  title,
  fieldLabel,
  placeholder,
  value,
  onChange,
  onNext,
  nextLabel,
  canAdvance,
  inputMode = "text",
  autoComplete,
  maxLength,
}: {
  currentStep: number;
  totalSteps: number;
  title: ReactNode;
  fieldLabel: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onNext: () => void;
  nextLabel: string;
  canAdvance: boolean;
  inputMode?: "text" | "numeric";
  autoComplete?: string;
  maxLength?: number;
}) {
  return (
    <section className="journey-screen question-screen text-entry-screen">
      <div className="screen-content question-content text-entry-content">
        <StepCounter currentStep={currentStep} totalSteps={totalSteps} />
        <h2 className="question-title text-entry-title">{title}</h2>
        <div className="options-stack text-entry-stack">
          <label className="text-entry-card" data-filled={value.trim() ? true : undefined}>
            <span className="text-entry-label">{fieldLabel}</span>
            <input
              aria-label={fieldLabel}
              autoComplete={autoComplete}
              className="text-entry-input"
              inputMode={inputMode}
              maxLength={maxLength}
              placeholder={placeholder}
              type="text"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && canAdvance) {
                  event.preventDefault();
                  onNext();
                }
              }}
            />
          </label>
        </div>
      </div>
      <div className="bottom-controls text-entry-controls">
        <RoundNextButton disabled={!canAdvance} label={nextLabel} onClick={onNext} />
        <ProgressDots activeIndex={currentStep - 1} total={totalSteps} />
      </div>
    </section>
  );
}

function SpendingScreen({
  onNext,
  totalSteps,
  selectedValue,
  onSelect,
}: {
  onNext: () => void;
  totalSteps: number;
  selectedValue?: string;
  onSelect: (value: string) => void;
}) {
  return (
    <section className="journey-screen question-screen spending-screen">
      <div className="screen-content question-content spending-content">
        <StepCounter currentStep={3} totalSteps={totalSteps} />
        <h2 className="question-title">
          Quanto você <span>gasta</span>
          <br />
          no cartão <span>por mês?</span>
        </h2>
        <div className="options-stack spending-options">
          {spendingOptions.map((option) => (
            <OptionButton
              key={option}
              onClick={() => onSelect(option)}
              selected={selectedValue === option}
            >
              {option}
            </OptionButton>
          ))}
        </div>
      </div>
      <div className="bottom-controls">
        <RoundNextButton label="Avançar para cartão principal" onClick={onNext} />
        <ProgressDots activeIndex={2} total={totalSteps} />
      </div>
    </section>
  );
}

function CardScreen({
  onNext,
  totalSteps,
  selectedValue,
  onSelect,
}: {
  onNext: () => void;
  totalSteps: number;
  selectedValue?: string;
  onSelect: (value: string) => void;
}) {
  return (
    <section className="journey-screen question-screen card-screen">
      <div className="screen-content question-content card-content">
        <StepCounter currentStep={4} totalSteps={totalSteps} />
        <h2 className="question-title card-question">
          Você <span>concentra</span> seus
          <br />
          gastos em um cartão
          <br />
          <span>principal?</span>
        </h2>
        <CreditCardVisual />
        <div className="options-stack card-options">
          {cardOptions.map((option) => (
            <OptionButton
              key={option}
              onClick={() => onSelect(option)}
              selected={selectedValue === option}
            >
              {option}
            </OptionButton>
          ))}
        </div>
      </div>
      <div className="bottom-controls">
        <RoundNextButton label="Avançar para objetivo da viagem" onClick={onNext} />
        <ProgressDots activeIndex={3} total={totalSteps} />
      </div>
    </section>
  );
}

function GoalScreen({
  onNext,
  totalSteps,
  selectedValue,
  onSelect,
}: {
  onNext: () => void;
  totalSteps: number;
  selectedValue?: string;
  onSelect: (value: string) => void;
}) {
  return (
    <section className="journey-screen question-screen goal-screen">
      <div className="cabin-scene" aria-hidden="true">
        <span className="window-frame" />
        <span className="seat-shape" />
      </div>
      <div className="screen-content question-content goal-content">
        <StepCounter currentStep={5} totalSteps={totalSteps} />
        <h2 className="question-title goal-question">
          O que você gostaria
          <br />
          de <span>melhorar</span> nas
          <br />
          suas viagens?
        </h2>
        <div className="options-stack icon-options">
          {goalOptions.map(({ icon: Icon, label }) => (
            <OptionButton
              key={label}
              onClick={() => onSelect(label)}
              selected={selectedValue === label}
            >
              <Icon size={31} strokeWidth={1.7} />
              <span>{label}</span>
            </OptionButton>
          ))}
        </div>
      </div>
      <div className="bottom-controls goal-controls">
        <RoundNextButton label="Avançar para companhia de viagem" onClick={onNext} />
        <ProgressDots activeIndex={4} total={totalSteps} />
      </div>
    </section>
  );
}

function ResultScreen({
  currentStep,
  onNext,
  totalSteps,
}: {
  currentStep: number;
  onNext: () => void;
  totalSteps: number;
}) {
  return (
    <section className="journey-screen result-screen">
      <div className="result-content">
        <StepCounter currentStep={currentStep} totalSteps={totalSteps} />
        <BrandLogo />
        <h2 className="result-title">
          Sua viagem para
          <br />
          <span>Orlando</span> custou mais
          <br />
          do que precisava.
        </h2>
        <div className="trip-meta" aria-label="Detalhes da viagem">
          <span>
            <MapPin size={13} /> Orlando, EUA
          </span>
          <span>
            <CalendarDays size={13} /> Julho/2024
          </span>
          <span>
            <UserRoundCheck size={13} /> 2 adultos + 2 crianças
          </span>
        </div>
        <div className="price-card paid-card">
          <span>Você pagou:</span>
          <strong>R$ 18.420</strong>
        </div>
        <div className="down-marker" aria-hidden="true">
          <ArrowDown size={26} strokeWidth={1.5} />
        </div>
        <div className="price-card could-card">
          <span>Poderia ter pago:</span>
          <strong>R$ 7.040</strong>
        </div>
        <div className="saving-block">
          <span>Economia potencial:</span>
          <strong>R$ 11.380</strong>
        </div>
        <div className="result-separator" aria-hidden="true">
          <span />
          <Sparkles size={17} />
          <span />
        </div>
        <p className="result-copy">
          O problema não era o valor da viagem.
          <br />
          Era a <span>falta de estratégia</span> antes dela.
        </p>
        <button className="primary-cta" type="button" onClick={onNext}>
          Continuar meu diagnóstico
          <ArrowRight size={24} strokeWidth={1.6} />
        </button>
        <p className="security-note">Seus dados estão 100% seguros e protegidos.</p>
      </div>
    </section>
  );
}

function FocusQuestionScreen({
  currentStep,
  totalSteps,
  config,
  selectedValue,
  onSelect,
  onNext,
}: {
  currentStep: number;
  totalSteps: number;
  config: FocusScreenConfig;
  selectedValue?: string;
  onSelect: (value: string) => void;
  onNext: () => void;
}) {
  return (
    <section className="journey-screen question-screen focus-screen">
      <div className="screen-content question-content focus-content">
        <StepCounter currentStep={currentStep} totalSteps={totalSteps} />
        <h2 className="question-title focus-title">{config.titleLines.join(" ")}</h2>
        <div className="options-stack icon-options focus-options">
          {config.options.map(({ icon: Icon, label }) => (
            <OptionButton
              key={label}
              onClick={() => onSelect(label)}
              selected={selectedValue === label}
            >
              <Icon size={29} strokeWidth={1.7} />
              <span>{label}</span>
            </OptionButton>
          ))}
        </div>
      </div>
      <div className="bottom-controls focus-controls">
        <RoundNextButton label={config.nextLabel} onClick={onNext} />
        <ProgressDots activeIndex={currentStep - 1} total={totalSteps} />
      </div>
    </section>
  );
}

function FinalScreen({ totalSteps }: { totalSteps: number }) {
  return (
    <section className="journey-screen final-screen">
      <div className="jet-scene" aria-hidden="true">
        <span className="jet-body" />
        <span className="jet-window jet-window-one" />
        <span className="jet-stairs" />
      </div>
      <div className="screen-content final-content">
        <StepCounter currentStep={totalSteps} totalSteps={totalSteps} />
        <BrandLogo />
        <h2 className="final-title">
          Nós gerimos sua
          <br />
          carteira de milhas
          <br />
          <span>para você.</span>
        </h2>
        <div className="services-list">
          {serviceItems.map(({ icon: Icon, label }) => (
            <div className="service-item" key={label}>
              <Icon size={22} strokeWidth={1.7} />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bottom-controls final-controls">
        <button className="lock-button" type="button" aria-label="Jornada protegida">
          <LockKeyhole size={26} strokeWidth={1.8} />
        </button>
        <ProgressDots activeIndex={totalSteps - 1} total={totalSteps} />
      </div>
    </section>
  );
}

export function LumarJourney() {
  const [activeStep, setActiveStep] = useState(0);
  const [phase, setPhase] = useState<TransitionPhase>("idle");
  const [answers, setAnswers] = useState<Partial<Record<JourneyAnswerKey, string>>>({});
  const [loaderKind, setLoaderKind] = useState<LoaderKind>("centered");
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [fakeProgress, setFakeProgress] = useState(0);
  const progressAnimationFrameRef = useRef<number | null>(null);
  const transitionLockedRef = useRef(false);
  const shouldAskDreamTripDetails = answers.idealTrip === dreamTripOptionLabel;
  const totalSteps = 13 + (shouldAskDreamTripDetails ? 1 : 0);
  const detailStepOffset = shouldAskDreamTripDetails ? 1 : 0;

  const getTransitionMeta = (currentStep: number, nextStep: number) => {
    const useCenteredLoader = nextStep === totalSteps - 1;
    const ratio = nextStep / Math.max(1, totalSteps - 1);
    const exaggeratedProgress = Math.min(94, Math.round(42 + Math.pow(ratio, 0.58) * 50));

    return {
      fakeProgress: exaggeratedProgress,
      loaderKind: useCenteredLoader ? "centered" : "topbar",
    } as const;
  };

  const goNext = () => {
    const nextStep = Math.min(activeStep + 1, totalSteps - 1);

    if (nextStep === activeStep || phase !== "idle" || transitionLockedRef.current) {
      return;
    }

    const transitionMeta = getTransitionMeta(activeStep, nextStep);

    transitionLockedRef.current = true;
    setLoaderKind(transitionMeta.loaderKind);
    setAnimatedProgress(transitionMeta.loaderKind === "topbar" ? 8 : 0);
    setFakeProgress(transitionMeta.fakeProgress);
    setPhase("pressing");

    window.setTimeout(() => {
      setPhase("exiting");
    }, transitionTiming.press);

    window.setTimeout(() => {
      setPhase("loading");

      if (transitionMeta.loaderKind === "topbar") {
        if (progressAnimationFrameRef.current !== null) {
          window.cancelAnimationFrame(progressAnimationFrameRef.current);
        }

        progressAnimationFrameRef.current = window.requestAnimationFrame(() => {
          setAnimatedProgress(transitionMeta.fakeProgress);
          progressAnimationFrameRef.current = null;
        });
      }
    }, transitionTiming.press + transitionTiming.exit);

    window.setTimeout(() => {
      setActiveStep(nextStep);
      setPhase("entering");
    }, transitionTiming.press + transitionTiming.exit + transitionTiming.load);

    window.setTimeout(() => {
      setPhase("idle");
      setAnimatedProgress(0);
      transitionLockedRef.current = false;
    }, transitionTiming.press + transitionTiming.exit + transitionTiming.load + transitionTiming.enter);
  };

  const selectAnswer = (key: JourneyAnswerKey, value: string) => {
    setAnswers((current) => ({
      ...current,
      [key]: value,
    }));
    goNext();
  };

  const setAnswer = (key: JourneyAnswerKey, value: string) => {
    setAnswers((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const remainingFocusScreens = focusScreenConfigs.slice(2);

  const screens = [
    <TextEntryScreen
      key="full-name"
      canAdvance={Boolean(answers.fullName?.trim())}
      currentStep={1}
      fieldLabel="Nome"
      nextLabel="Avançar para CPF"
      onChange={(value) => setAnswer("fullName", value)}
      onNext={goNext}
      placeholder="Digite seu nome completo"
      title={<>Nome</>}
      totalSteps={totalSteps}
      value={answers.fullName ?? ""}
      autoComplete="name"
    />,
    <TextEntryScreen
      key="cpf"
      canAdvance={hasCompletedCpf(answers.cpf)}
      currentStep={2}
      fieldLabel="CPF"
      inputMode="numeric"
      maxLength={14}
      nextLabel="Avançar para gastos mensais"
      onChange={(value) => setAnswer("cpf", formatCpf(value))}
      onNext={goNext}
      placeholder="000.000.000-00"
      title={<>CPF</>}
      totalSteps={totalSteps}
      value={answers.cpf ?? ""}
      autoComplete="off"
    />,
    <SpendingScreen
      key="spending"
      onNext={goNext}
      onSelect={(value) => selectAnswer("monthlySpending", value)}
      selectedValue={answers.monthlySpending}
      totalSteps={totalSteps}
    />,
    <CardScreen
      key="card"
      onNext={goNext}
      onSelect={(value) => selectAnswer("cardConcentration", value)}
      selectedValue={answers.cardConcentration}
      totalSteps={totalSteps}
    />,
    <GoalScreen
      key="goal"
      onNext={goNext}
      onSelect={(value) => selectAnswer("travelGoal", value)}
      selectedValue={answers.travelGoal}
      totalSteps={totalSteps}
    />,
    ...focusScreenConfigs.slice(0, 2).map((config, index) => (
      <FocusQuestionScreen
        key={config.id}
        config={config}
        currentStep={index + 6}
        onNext={goNext}
        onSelect={(value) => selectAnswer(config.id, value)}
        selectedValue={answers[config.id]}
        totalSteps={totalSteps}
      />
    )),
    ...(shouldAskDreamTripDetails
      ? [
          <TextEntryScreen
            key="dream-trip-details"
            canAdvance={Boolean(answers.dreamTripDetails?.trim())}
            currentStep={8}
            fieldLabel="Viagem dos sonhos"
            nextLabel="Avançar para cartões"
            onChange={(value) => setAnswer("dreamTripDetails", value)}
            onNext={goNext}
            placeholder="Conte qual viagem você quer realizar"
            title={
              <>
                Qual e a sua
                <br />
                viagem dos sonhos?
              </>
            }
            totalSteps={totalSteps}
            value={answers.dreamTripDetails ?? ""}
            autoComplete="off"
          />,
        ]
      : []),
    ...remainingFocusScreens.map((config, index) => (
      <FocusQuestionScreen
        key={config.id}
        config={config}
        currentStep={8 + detailStepOffset + index}
        onNext={goNext}
        onSelect={(value) => selectAnswer(config.id, value)}
        selectedValue={answers[config.id]}
        totalSteps={totalSteps}
      />
    )),
    <ResultScreen
      key="result"
      currentStep={totalSteps - 1}
      onNext={goNext}
      totalSteps={totalSteps}
    />,
    <FinalScreen key="final" totalSteps={totalSteps} />,
  ];

  return (
    <main className="journey-shell" data-journey="lumar-advisory">
      <div
        className="journey-viewport"
        data-active-screen={activeStep + 1}
        data-loader-kind={loaderKind}
        data-transitioning={phase !== "idle"}
        aria-busy={phase !== "idle"}
      >
        <div
          className="journey-stage"
          data-loader-kind={loaderKind}
          data-phase={phase}
          data-step={activeStep + 1}
        >
          {screens[activeStep]}
        </div>
        {phase === "loading" && loaderKind === "centered" ? <JourneyLoader /> : null}
        {phase === "loading" && loaderKind === "topbar" ? (
          <JourneyProgressBar progress={animatedProgress || fakeProgress} />
        ) : null}
      </div>
    </main>
  );
}
