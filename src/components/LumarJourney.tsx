"use client";

import {
  ArrowDown,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  CircleUserRound,
  CreditCard,
  Headphones,
  LockKeyhole,
  MapPin,
  Route,
  Sparkles,
  Sprout,
  UserRoundCheck,
} from "lucide-react";
import { Fragment, useRef, useState, type ComponentType, type ReactNode } from "react";

type TransitionPhase = "idle" | "pressing" | "exiting" | "loading" | "entering";
type LoaderKind = "centered" | "topbar";
type JourneyIcon = ComponentType<{ size?: number; strokeWidth?: number }>;

type RegistrationAnswerKey = "fullName" | "email" | "whatsapp" | "cityState" | "age";
type ChoiceAnswerKey =
  | "hasCreditCard"
  | "cardAccumulatesMiles"
  | "usedMilesToTravel"
  | "travelFrequency"
  | "travelClass"
  | "dateFlexibility"
  | "hotelPriority"
  | "soloDecision"
  | "travelBlocker";
type LastTripTextKey = "destination" | "travelMonth" | "totalPaid" | "tripDurationDays";
type LastTripSelectKey = "adults" | "children";
type LastTripMultiKey = "mainCostsIncluded";
type SingleSelectAnswerKey = ChoiceAnswerKey | LastTripSelectKey;

type RegistrationAnswers = Record<RegistrationAnswerKey, string>;
type QuestionnaireAnswers = Record<ChoiceAnswerKey, string>;
type LastTripAnswers = {
  destination: string;
  travelMonth: string;
  adults: string;
  children: string;
  totalPaid: string;
  tripDurationDays: string;
  mainCostsIncluded: string[];
};

type SingleSelectOption = {
  label: string;
  value: string;
};

type RegistrationFieldConfig = {
  id: RegistrationAnswerKey;
  label: string;
  placeholder: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  maxLength?: number;
};

type SelectQuestionConfig = {
  id: SingleSelectAnswerKey;
  titleLines: string[];
  options: SingleSelectOption[];
  nextLabel: string;
  eyebrow?: string;
};

type TextQuestionConfig = {
  id: LastTripTextKey;
  titleLines: string[];
  fieldLabel: string;
  placeholder: string;
  nextLabel: string;
  eyebrow?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  maxLength?: number;
  formatValue?: (value: string) => string;
  isComplete: (value: string) => boolean;
};

type MultiSelectQuestionConfig = {
  id: LastTripMultiKey;
  titleLines: string[];
  options: SingleSelectOption[];
  nextLabel: string;
  eyebrow?: string;
  minSelections?: number;
};

type JourneySubmissionPayload = {
  registration: {
    fullName: string;
    email: string;
    whatsapp: string;
    cityState: string;
    age: number;
  };
  questionnaire: QuestionnaireAnswers;
  lastTrip: {
    destination: string;
    travel_month: string;
    adults: number;
    children: number;
    total_paid: number;
    trip_duration_days: number;
    main_costs_included: string[];
  };
};

type ServiceItem = {
  label: string;
  icon: JourneyIcon;
};

const transitionTiming = {
  press: 90,
  exit: 220,
  load: 320,
  enter: 380,
};

const initialRegistrationAnswers: RegistrationAnswers = {
  fullName: "",
  email: "",
  whatsapp: "",
  cityState: "",
  age: "",
};

const initialQuestionnaireAnswers: QuestionnaireAnswers = {
  hasCreditCard: "",
  cardAccumulatesMiles: "",
  usedMilesToTravel: "",
  travelFrequency: "",
  travelClass: "",
  dateFlexibility: "",
  hotelPriority: "",
  soloDecision: "",
  travelBlocker: "",
};

const initialLastTripAnswers: LastTripAnswers = {
  destination: "",
  travelMonth: "",
  adults: "",
  children: "",
  totalPaid: "",
  tripDurationDays: "",
  mainCostsIncluded: [],
};

const registrationFields: RegistrationFieldConfig[] = [
  {
    id: "fullName",
    label: "Nome completo",
    placeholder: "Digite seu nome completo",
    autoComplete: "name",
  },
  {
    id: "email",
    label: "E-mail",
    placeholder: "voce@exemplo.com",
    autoComplete: "email",
    inputMode: "email",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    placeholder: "(11) 98765-4321",
    autoComplete: "tel",
    inputMode: "tel",
    maxLength: 15,
  },
  {
    id: "cityState",
    label: "Cidade/Estado",
    placeholder: "Ex.: Sao Paulo/SP",
    autoComplete: "address-level2",
  },
  {
    id: "age",
    label: "Idade",
    placeholder: "34",
    inputMode: "numeric",
    maxLength: 3,
  },
];

const choiceQuestionConfigs: SelectQuestionConfig[] = [
  {
    id: "hasCreditCard",
    titleLines: ["Você possui", "cartão de crédito?"],
    options: [
      { label: "Sim", value: "Sim" },
      { label: "Não", value: "Não" },
    ],
    nextLabel: "Avançar para acúmulo de milhas",
  },
  {
    id: "cardAccumulatesMiles",
    titleLines: ["Seu cartão acumula", "pontos/milhas?"],
    options: [
      { label: "Sim", value: "Sim" },
      { label: "Não", value: "Não" },
      { label: "Não sei", value: "Não sei" },
    ],
    nextLabel: "Avançar para uso de milhas",
  },
  {
    id: "usedMilesToTravel",
    titleLines: ["Já utilizou milhas", "para viajar?"],
    options: [
      { label: "Sim", value: "Sim" },
      { label: "Não", value: "Não" },
    ],
    nextLabel: "Avançar para frequência de viagens",
  },
  {
    id: "travelFrequency",
    titleLines: ["Com que frequência", "você viaja?"],
    options: [
      { label: "1x por ano", value: "1x por ano" },
      { label: "2–3x por ano", value: "2–3x por ano" },
      { label: "4+ vezes", value: "4+ vezes" },
    ],
    nextLabel: "Avançar para classe da viagem",
  },
  {
    id: "travelClass",
    titleLines: ["Qual classe", "costuma viajar?"],
    options: [
      { label: "Econômica", value: "Econômica" },
      { label: "Econômica premium", value: "Econômica premium" },
      { label: "Executiva", value: "Executiva" },
      { label: "Primeira classe", value: "Primeira classe" },
    ],
    nextLabel: "Avançar para flexibilidade de datas",
  },
  {
    id: "dateFlexibility",
    titleLines: ["Suas datas são"],
    options: [
      { label: "Fixas", value: "Fixas" },
      {
        label: "Tenho alguns dias de flexibilidade",
        value: "Tenho alguns dias de flexibilidade",
      },
      { label: "Totalmente flexíveis", value: "Totalmente flexíveis" },
    ],
    nextLabel: "Avançar para hospedagem",
  },
  {
    id: "hotelPriority",
    eyebrow: "Perfil de Hospedagem",
    titleLines: ["O que é mais importante", "na escolha do hotel?"],
    options: [
      { label: "Localização", value: "Localização" },
      { label: "Luxo", value: "Luxo" },
      { label: "Café da manhã", value: "Café da manhã" },
      { label: "Estrutura para crianças", value: "Estrutura para crianças" },
      { label: "Economia", value: "Economia" },
      { label: "Vista", value: "Vista" },
      { label: "All Inclusive", value: "All Inclusive" },
    ],
    nextLabel: "Avançar para decisão da viagem",
  },
  {
    id: "soloDecision",
    titleLines: ["Você é a única pessoa", "responsável pela decisão", "da viagem?"],
    options: [
      { label: "Sim", value: "Sim" },
      {
        label: "Não, preciso alinhar com outras pessoas",
        value: "Não, preciso alinhar com outras pessoas",
      },
    ],
    nextLabel: "Avançar para impedimentos",
  },
  {
    id: "travelBlocker",
    titleLines: ["O que mais te impede", "hoje de viajar mais?"],
    options: [
      { label: "Falta de dinheiro", value: "Falta de dinheiro" },
      { label: "Falta de planejamento", value: "Falta de planejamento" },
      { label: "Não sei por onde começar", value: "Não sei por onde começar" },
      { label: "Falta de tempo", value: "Falta de tempo" },
      { label: "Preços altos", value: "Preços altos" },
    ],
    nextLabel: "Avançar para última viagem",
  },
];

const lastTripTextQuestionConfigs: TextQuestionConfig[] = [
  {
    id: "destination",
    titleLines: ["Qual foi o destino", "da sua última viagem?"],
    fieldLabel: "Destino",
    placeholder: "Ex.: Orlando, EUA",
    nextLabel: "Avançar para mês da viagem",
    isComplete: (value) => Boolean(value.trim()),
  },
  {
    id: "travelMonth",
    titleLines: ["Em que mês/ano", "foi essa viagem?"],
    fieldLabel: "Mês da viagem",
    placeholder: "Ex.: Julho/2024",
    nextLabel: "Avançar para adultos",
    isComplete: (value) => Boolean(value.trim()),
  },
];

const lastTripPartyQuestionConfigs: SelectQuestionConfig[] = [
  {
    id: "adults",
    titleLines: ["Quantos adultos", "viajaram?"],
    options: [
      { label: "1 adulto", value: "1" },
      { label: "2 adultos", value: "2" },
      { label: "3 adultos", value: "3" },
      { label: "4+ adultos", value: "4" },
    ],
    nextLabel: "Avançar para crianças",
  },
  {
    id: "children",
    titleLines: ["Quantas crianças", "viajaram?"],
    options: [
      { label: "0 crianças", value: "0" },
      { label: "1 criança", value: "1" },
      { label: "2 crianças", value: "2" },
      { label: "3+ crianças", value: "3" },
    ],
    nextLabel: "Avançar para valor total",
  },
];

const lastTripPaymentQuestionConfigs: TextQuestionConfig[] = [
  {
    id: "totalPaid",
    titleLines: ["Quanto você pagou", "no total?"],
    fieldLabel: "Valor total pago",
    placeholder: "18420",
    inputMode: "numeric",
    maxLength: 9,
    nextLabel: "Avançar para duração da viagem",
    formatValue: (value) => formatDigits(value, 9),
    isComplete: (value) => parseInteger(value) > 0,
  },
  {
    id: "tripDurationDays",
    titleLines: ["Quantos dias", "durou a viagem?"],
    fieldLabel: "Duração da viagem",
    placeholder: "10",
    inputMode: "numeric",
    maxLength: 3,
    nextLabel: "Avançar para custos incluídos",
    formatValue: (value) => formatDigits(value, 3),
    isComplete: (value) => parseInteger(value) > 0,
  },
];

const lastTripCostQuestionConfig: MultiSelectQuestionConfig = {
  id: "mainCostsIncluded",
  titleLines: ["O que estava incluído", "nesse valor?"],
  options: [
    { label: "Passagem", value: "passagem" },
    { label: "Hotel", value: "hotel" },
    { label: "Ingressos", value: "ingressos" },
    { label: "Traslado", value: "traslado" },
    { label: "Alimentação", value: "alimentacao" },
    { label: "Aluguel de carro", value: "aluguel_de_carro" },
  ],
  nextLabel: "Avançar para resultado",
  minSelections: 1,
};

const serviceItems: ServiceItem[] = [
  { label: "Estratégia de cartões e bancos", icon: CreditCard },
  { label: "Gestão e multiplicação de pontos", icon: Sprout },
  { label: "Emissões e upgrades", icon: Route },
  { label: "Planejamento de viagens", icon: BriefcaseBusiness },
  { label: "Acompanhamento contínuo", icon: Headphones },
  { label: "Suporte especializado", icon: CircleUserRound },
];

function delay(duration: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, duration);
  });
}

function formatDigits(value: string, maxLength: number) {
  return value.replace(/\D/g, "").slice(0, maxLength);
}

function formatPhone(value: string) {
  const digits = formatDigits(value, 11);

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 7) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }

  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatAge(value: string) {
  return formatDigits(value, 3);
}

function parseInteger(value: string) {
  const parsedValue = Number.parseInt(value.replace(/\D/g, ""), 10);

  return Number.isFinite(parsedValue) ? parsedValue : 0;
}

function hasValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function hasValidPhone(value: string) {
  const digitsLength = value.replace(/\D/g, "").length;

  return digitsLength === 10 || digitsLength === 11;
}

function hasValidAge(value: string) {
  const age = parseInteger(value);

  return age > 0 && age < 121;
}

function hasCompletedRegistration(answers: RegistrationAnswers) {
  return Boolean(
    answers.fullName.trim() &&
      hasValidEmail(answers.email) &&
      hasValidPhone(answers.whatsapp) &&
      answers.cityState.trim() &&
      hasValidAge(answers.age),
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/\u00a0/g, " ");
}

function roundToNearestTen(value: number) {
  return Math.round(value / 10) * 10;
}

function buildPartySummary(adults: number, children: number) {
  const adultLabel = `${adults} ${adults === 1 ? "adulto" : "adultos"}`;

  if (children <= 0) {
    return adultLabel;
  }

  return `${adultLabel} + ${children} ${children === 1 ? "criança" : "crianças"}`;
}

function buildResultSummary(lastTripAnswers: LastTripAnswers) {
  const totalPaid = parseInteger(lastTripAnswers.totalPaid) || 18420;
  const potentialSavings = roundToNearestTen(totalPaid * 0.618);
  const couldHavePaid = Math.max(0, totalPaid - potentialSavings);
  const destination = lastTripAnswers.destination.trim() || "Orlando, EUA";
  const titleDestination = destination.split(",")[0]?.trim() || destination;
  const travelMonth = lastTripAnswers.travelMonth.trim() || "Julho/2024";
  const adults = parseInteger(lastTripAnswers.adults) || 2;
  const children = parseInteger(lastTripAnswers.children);

  return {
    destination,
    titleDestination,
    travelMonth,
    partySummary: buildPartySummary(adults, children),
    totalPaid,
    couldHavePaid,
    potentialSavings,
  };
}

function buildSubmissionPayload(
  registrationAnswers: RegistrationAnswers,
  questionnaireAnswers: QuestionnaireAnswers,
  lastTripAnswers: LastTripAnswers,
): JourneySubmissionPayload {
  return {
    registration: {
      fullName: registrationAnswers.fullName.trim(),
      email: registrationAnswers.email.trim(),
      whatsapp: registrationAnswers.whatsapp,
      cityState: registrationAnswers.cityState.trim(),
      age: parseInteger(registrationAnswers.age),
    },
    questionnaire: {
      ...questionnaireAnswers,
    },
    lastTrip: {
      destination: lastTripAnswers.destination.trim(),
      travel_month: lastTripAnswers.travelMonth.trim(),
      adults: parseInteger(lastTripAnswers.adults),
      children: parseInteger(lastTripAnswers.children),
      total_paid: parseInteger(lastTripAnswers.totalPaid),
      trip_duration_days: parseInteger(lastTripAnswers.tripDurationDays),
      main_costs_included: lastTripAnswers.mainCostsIncluded,
    },
  };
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
  onClick: () => void | Promise<void>;
  disabled?: boolean;
}) {
  return (
    <button
      className="round-next"
      type="button"
      aria-label={label}
      onClick={() => {
        void onClick();
      }}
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
    >
      <span className="journey-progress-track">
        <span className="journey-progress-fill" style={{ width: `${progress}%` }} />
      </span>
    </div>
  );
}

function renderTitleLines(titleLines: string[]) {
  return titleLines.map((line, index) => (
    <Fragment key={`${line}-${index}`}>
      {line}
      {index < titleLines.length - 1 ? <br /> : null}
    </Fragment>
  ));
}

function QuestionShell({
  currentStep,
  totalSteps,
  eyebrow,
  title,
  titleClassName,
  sectionClassName,
  contentClassName,
  children,
}: {
  currentStep: number;
  totalSteps: number;
  eyebrow?: string;
  title: ReactNode;
  titleClassName?: string;
  sectionClassName?: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={`journey-screen question-screen question-flow-screen ${sectionClassName ?? ""}`.trim()}>
      <div className={`screen-content question-content question-flow-content ${contentClassName ?? ""}`.trim()}>
        <StepCounter currentStep={currentStep} totalSteps={totalSteps} />
        {eyebrow ? <p className="question-eyebrow">{eyebrow}</p> : null}
        <h2 className={`question-title ${titleClassName ?? ""}`.trim()}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

function TextFieldCard({
  fieldLabel,
  placeholder,
  value,
  onChange,
  onEnter,
  inputMode = "text",
  autoComplete,
  maxLength,
  className,
}: {
  fieldLabel: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void | Promise<void>;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  maxLength?: number;
  className?: string;
}) {
  return (
    <label
      className={className ? `text-entry-card ${className}` : "text-entry-card"}
      data-filled={value.trim() ? true : undefined}
    >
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
          if (event.key === "Enter") {
            event.preventDefault();
            void onEnter();
          }
        }}
      />
    </label>
  );
}

function RegistrationScreen({
  currentStep,
  totalSteps,
  answers,
  onChange,
  onNext,
}: {
  currentStep: number;
  totalSteps: number;
  answers: RegistrationAnswers;
  onChange: (key: RegistrationAnswerKey, value: string) => void;
  onNext: () => void | Promise<void>;
}) {
  const canAdvance = hasCompletedRegistration(answers);

  return (
    <QuestionShell
      currentStep={currentStep}
      totalSteps={totalSteps}
      eyebrow="Cadastro básico"
      title="Dados do cliente"
      titleClassName="registration-title"
      sectionClassName="registration-screen"
      contentClassName="registration-content"
    >
      <div className="options-stack registration-stack">
        {registrationFields.slice(0, 3).map((field) => (
          <TextFieldCard
            key={field.id}
            autoComplete={field.autoComplete}
            fieldLabel={field.label}
            inputMode={field.inputMode}
            maxLength={field.maxLength}
            placeholder={field.placeholder}
            value={answers[field.id]}
            onChange={(value) => onChange(field.id, value)}
            onEnter={() => {
              if (canAdvance) {
                return onNext();
              }
            }}
          />
        ))}
        <div className="registration-inline">
          {registrationFields.slice(3).map((field) => (
            <TextFieldCard
              key={field.id}
              autoComplete={field.autoComplete}
              className={field.id === "age" ? "registration-card-age" : "registration-card-city"}
              fieldLabel={field.label}
              inputMode={field.inputMode}
              maxLength={field.maxLength}
              placeholder={field.placeholder}
              value={answers[field.id]}
              onChange={(value) => onChange(field.id, value)}
              onEnter={() => {
                if (canAdvance) {
                  return onNext();
                }
              }}
            />
          ))}
        </div>
      </div>
      <div className="bottom-controls question-flow-controls registration-controls">
        <RoundNextButton
          disabled={!canAdvance}
          label="Avançar para cartão de crédito"
          onClick={onNext}
        />
        <ProgressDots activeIndex={currentStep - 1} total={totalSteps} />
      </div>
    </QuestionShell>
  );
}

function SelectQuestionScreen({
  currentStep,
  totalSteps,
  config,
  selectedValue,
  onSelect,
  onNext,
}: {
  currentStep: number;
  totalSteps: number;
  config: SelectQuestionConfig;
  selectedValue?: string;
  onSelect: (value: string) => void;
  onNext: () => void | Promise<void>;
}) {
  return (
    <QuestionShell
      currentStep={currentStep}
      totalSteps={totalSteps}
      eyebrow={config.eyebrow}
      title={renderTitleLines(config.titleLines)}
      titleClassName="focus-title"
      sectionClassName="choice-screen"
      contentClassName="focus-content choice-content"
    >
      <div className="options-stack focus-options choice-options">
        {config.options.map((option) => (
          <OptionButton
            key={option.label}
            onClick={() => onSelect(option.value)}
            selected={selectedValue === option.value}
          >
            <span>{option.label}</span>
          </OptionButton>
        ))}
      </div>
      <div className="bottom-controls question-flow-controls focus-controls choice-controls">
        <RoundNextButton disabled={!selectedValue} label={config.nextLabel} onClick={onNext} />
        <ProgressDots activeIndex={currentStep - 1} total={totalSteps} />
      </div>
    </QuestionShell>
  );
}

function TextQuestionScreen({
  currentStep,
  totalSteps,
  config,
  value,
  onChange,
  onNext,
}: {
  currentStep: number;
  totalSteps: number;
  config: TextQuestionConfig;
  value: string;
  onChange: (value: string) => void;
  onNext: () => void | Promise<void>;
}) {
  const canAdvance = config.isComplete(value);

  return (
    <QuestionShell
      currentStep={currentStep}
      totalSteps={totalSteps}
      eyebrow={config.eyebrow}
      title={renderTitleLines(config.titleLines)}
      titleClassName="text-entry-title"
      sectionClassName="text-question-screen"
      contentClassName="text-question-content"
    >
      <div className="options-stack text-entry-stack trip-text-stack">
        <TextFieldCard
          autoComplete={config.autoComplete}
          className="trip-text-card"
          fieldLabel={config.fieldLabel}
          inputMode={config.inputMode}
          maxLength={config.maxLength}
          placeholder={config.placeholder}
          value={value}
          onChange={(nextValue) => onChange(config.formatValue ? config.formatValue(nextValue) : nextValue)}
          onEnter={() => {
            if (canAdvance) {
              return onNext();
            }
          }}
        />
      </div>
      <div className="bottom-controls question-flow-controls text-entry-controls trip-text-controls">
        <RoundNextButton disabled={!canAdvance} label={config.nextLabel} onClick={onNext} />
        <ProgressDots activeIndex={currentStep - 1} total={totalSteps} />
      </div>
    </QuestionShell>
  );
}

function MultiSelectQuestionScreen({
  currentStep,
  totalSteps,
  config,
  selectedValues,
  onToggle,
  onNext,
}: {
  currentStep: number;
  totalSteps: number;
  config: MultiSelectQuestionConfig;
  selectedValues: string[];
  onToggle: (value: string) => void;
  onNext: () => void | Promise<void>;
}) {
  const minimumSelections = config.minSelections ?? 1;
  const canAdvance = selectedValues.length >= minimumSelections;

  return (
    <QuestionShell
      currentStep={currentStep}
      totalSteps={totalSteps}
      eyebrow={config.eyebrow}
      title={renderTitleLines(config.titleLines)}
      titleClassName="focus-title"
      sectionClassName="choice-screen"
      contentClassName="focus-content choice-content"
    >
      <div className="options-stack focus-options choice-options">
        {config.options.map((option) => (
          <OptionButton
            key={option.value}
            onClick={() => onToggle(option.value)}
            selected={selectedValues.includes(option.value)}
          >
            <span>{option.label}</span>
          </OptionButton>
        ))}
      </div>
      <div className="bottom-controls question-flow-controls focus-controls choice-controls">
        <RoundNextButton disabled={!canAdvance} label={config.nextLabel} onClick={onNext} />
        <ProgressDots activeIndex={currentStep - 1} total={totalSteps} />
      </div>
    </QuestionShell>
  );
}

function ResultScreen({
  currentStep,
  totalSteps,
  onNext,
  result,
}: {
  currentStep: number;
  totalSteps: number;
  onNext: () => void | Promise<void>;
  result: ReturnType<typeof buildResultSummary>;
}) {
  return (
    <section className="journey-screen result-screen">
      <div className="result-content">
        <StepCounter currentStep={currentStep} totalSteps={totalSteps} />
        <BrandLogo />
        <h2 className="result-title">
          Sua viagem para
          <br />
          <span>{result.titleDestination}</span> custou mais
          <br />
          do que precisava.
        </h2>
        <div className="trip-meta" aria-label="Detalhes da viagem">
          <span>
            <MapPin size={13} /> {result.destination}
          </span>
          <span>
            <CalendarDays size={13} /> {result.travelMonth}
          </span>
          <span>
            <UserRoundCheck size={13} /> {result.partySummary}
          </span>
        </div>
        <div className="price-card paid-card">
          <span>Você pagou:</span>
          <strong>{formatCurrency(result.totalPaid)}</strong>
        </div>
        <div className="down-marker" aria-hidden="true">
          <ArrowDown size={26} strokeWidth={1.5} />
        </div>
        <div className="price-card could-card">
          <span>Poderia ter pago:</span>
          <strong>{formatCurrency(result.couldHavePaid)}</strong>
        </div>
        <div className="saving-block">
          <span>Economia potencial:</span>
          <strong>{formatCurrency(result.potentialSavings)}</strong>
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
        <button
          className="primary-cta"
          type="button"
          onClick={() => {
            void onNext();
          }}
        >
          Continuar meu diagnóstico
          <ArrowRight size={24} strokeWidth={1.6} />
        </button>
        <p className="security-note">Seus dados estão 100% seguros e protegidos.</p>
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
  const [loaderKind, setLoaderKind] = useState<LoaderKind>("centered");
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [fakeProgress, setFakeProgress] = useState(0);
  const [registrationAnswers, setRegistrationAnswers] = useState(initialRegistrationAnswers);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState(initialQuestionnaireAnswers);
  const [lastTripAnswers, setLastTripAnswers] = useState(initialLastTripAnswers);
  const progressAnimationFrameRef = useRef<number | null>(null);
  const transitionLockedRef = useRef(false);
  const resultSummary = buildResultSummary(lastTripAnswers);

  const totalSteps =
    1 +
    choiceQuestionConfigs.length +
    lastTripTextQuestionConfigs.length +
    lastTripPartyQuestionConfigs.length +
    lastTripPaymentQuestionConfigs.length +
    1 +
    2;

  const resultScreenIndex = totalSteps - 2;

  const getTransitionMeta = (nextStep: number) => {
    const useCenteredLoader = nextStep >= resultScreenIndex;
    const ratio = nextStep / Math.max(1, totalSteps - 1);
    const exaggeratedProgress = Math.min(94, Math.round(42 + Math.pow(ratio, 0.58) * 50));

    return {
      fakeProgress: exaggeratedProgress,
      loaderKind: useCenteredLoader ? "centered" : "topbar",
      shouldSubmitBeforeEnter: nextStep === resultScreenIndex,
    } as const;
  };

  const submitJourneyAnswers = async () => {
    const payload = buildSubmissionPayload(
      registrationAnswers,
      questionnaireAnswers,
      lastTripAnswers,
    );

    try {
      const response = await fetch("/api/journey", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        console.error("Journey webhook request failed", response.status);
      }
    } catch (error) {
      console.error("Journey webhook request failed", error);
    }
  };

  const goNext = async () => {
    const nextStep = Math.min(activeStep + 1, totalSteps - 1);

    if (nextStep === activeStep || phase !== "idle" || transitionLockedRef.current) {
      return;
    }

    const transitionMeta = getTransitionMeta(nextStep);

    transitionLockedRef.current = true;
    setLoaderKind(transitionMeta.loaderKind);
    setAnimatedProgress(transitionMeta.loaderKind === "topbar" ? 8 : 0);
    setFakeProgress(transitionMeta.fakeProgress);
    setPhase("pressing");

    try {
      await delay(transitionTiming.press);
      setPhase("exiting");

      if (transitionMeta.loaderKind === "topbar") {
        if (progressAnimationFrameRef.current !== null) {
          window.cancelAnimationFrame(progressAnimationFrameRef.current);
        }

        progressAnimationFrameRef.current = window.requestAnimationFrame(() => {
          setAnimatedProgress(transitionMeta.fakeProgress);
          progressAnimationFrameRef.current = null;
        });

        await delay(transitionTiming.exit);
        setActiveStep(nextStep);
        setPhase("entering");
        await delay(transitionTiming.enter);
      } else {
        await delay(transitionTiming.exit);
        setPhase("loading");
        await Promise.all([
          delay(transitionTiming.load),
          transitionMeta.shouldSubmitBeforeEnter ? submitJourneyAnswers() : Promise.resolve(),
        ]);
        setActiveStep(nextStep);
        setPhase("entering");
        await delay(transitionTiming.enter);
      }
    } finally {
      setPhase("idle");
      setAnimatedProgress(0);
      transitionLockedRef.current = false;
    }
  };

  const setRegistrationAnswer = (key: RegistrationAnswerKey, value: string) => {
    const normalizedValue =
      key === "whatsapp" ? formatPhone(value) : key === "age" ? formatAge(value) : value;

    setRegistrationAnswers((current) => ({
      ...current,
      [key]: normalizedValue,
    }));
  };

  const selectQuestionnaireAnswer = (key: ChoiceAnswerKey, value: string) => {
    setQuestionnaireAnswers((current) => ({
      ...current,
      [key]: value,
    }));
    void goNext();
  };

  const selectLastTripOption = (key: LastTripSelectKey, value: string) => {
    setLastTripAnswers((current) => ({
      ...current,
      [key]: value,
    }));
    void goNext();
  };

  const setLastTripTextAnswer = (key: LastTripTextKey, value: string) => {
    const formatter = [...lastTripTextQuestionConfigs, ...lastTripPaymentQuestionConfigs].find(
      (config) => config.id === key,
    )?.formatValue;

    setLastTripAnswers((current) => ({
      ...current,
      [key]: formatter ? formatter(value) : value,
    }));
  };

  const toggleMainCostIncluded = (value: string) => {
    setLastTripAnswers((current) => ({
      ...current,
      mainCostsIncluded: current.mainCostsIncluded.includes(value)
        ? current.mainCostsIncluded.filter((item) => item !== value)
        : [...current.mainCostsIncluded, value],
    }));
  };

  const lastTripStartStep = 2 + choiceQuestionConfigs.length;
  const paymentQuestionsStartStep = lastTripStartStep + lastTripTextQuestionConfigs.length + lastTripPartyQuestionConfigs.length;
  const costQuestionStep = paymentQuestionsStartStep + lastTripPaymentQuestionConfigs.length;

  const screens = [
    <RegistrationScreen
      key="registration"
      answers={registrationAnswers}
      currentStep={1}
      totalSteps={totalSteps}
      onChange={setRegistrationAnswer}
      onNext={goNext}
    />,
    ...choiceQuestionConfigs.map((config, index) => (
      <SelectQuestionScreen
        key={config.id}
        config={config}
        currentStep={index + 2}
        totalSteps={totalSteps}
        selectedValue={questionnaireAnswers[config.id as ChoiceAnswerKey]}
        onNext={goNext}
        onSelect={(value) => selectQuestionnaireAnswer(config.id as ChoiceAnswerKey, value)}
      />
    )),
    ...lastTripTextQuestionConfigs.map((config, index) => (
      <TextQuestionScreen
        key={config.id}
        config={config}
        currentStep={lastTripStartStep + index}
        totalSteps={totalSteps}
        value={lastTripAnswers[config.id]}
        onChange={(value) => setLastTripTextAnswer(config.id, value)}
        onNext={goNext}
      />
    )),
    ...lastTripPartyQuestionConfigs.map((config, index) => (
      <SelectQuestionScreen
        key={config.id}
        config={config}
        currentStep={lastTripStartStep + lastTripTextQuestionConfigs.length + index}
        totalSteps={totalSteps}
        selectedValue={lastTripAnswers[config.id as LastTripSelectKey]}
        onNext={goNext}
        onSelect={(value) => selectLastTripOption(config.id as LastTripSelectKey, value)}
      />
    )),
    ...lastTripPaymentQuestionConfigs.map((config, index) => (
      <TextQuestionScreen
        key={config.id}
        config={config}
        currentStep={paymentQuestionsStartStep + index}
        totalSteps={totalSteps}
        value={lastTripAnswers[config.id]}
        onChange={(value) => setLastTripTextAnswer(config.id, value)}
        onNext={goNext}
      />
    )),
    <MultiSelectQuestionScreen
      key={lastTripCostQuestionConfig.id}
      config={lastTripCostQuestionConfig}
      currentStep={costQuestionStep}
      totalSteps={totalSteps}
      selectedValues={lastTripAnswers.mainCostsIncluded}
      onNext={goNext}
      onToggle={toggleMainCostIncluded}
    />,
    <ResultScreen
      key="result"
      currentStep={totalSteps - 1}
      onNext={goNext}
      result={resultSummary}
      totalSteps={totalSteps}
    />,
    <FinalScreen key="final" totalSteps={totalSteps} />,
  ];

  const showTopbarProgress =
    loaderKind === "topbar" && (phase === "exiting" || phase === "entering");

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
        {showTopbarProgress ? <JourneyProgressBar progress={animatedProgress || fakeProgress} /> : null}
      </div>
    </main>
  );
}