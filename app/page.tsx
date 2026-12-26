"use client";

import { useEffect, useReducer } from "react";

type Operator = "+" | "-" | "×" | "÷";

type CalculatorState = {
  display: string;
  previous: number | null;
  operator: Operator | null;
  waitingForOperand: boolean;
  overwrite: boolean;
  expression: string;
};

type CalculatorAction =
  | { type: "digit"; value: string }
  | { type: "decimal" }
  | { type: "operator"; value: Operator }
  | { type: "equals" }
  | { type: "clear" }
  | { type: "backspace" }
  | { type: "toggleSign" }
  | { type: "percent" };

const INITIAL_STATE: CalculatorState = {
  display: "0",
  previous: null,
  operator: null,
  waitingForOperand: false,
  overwrite: false,
  expression: "",
};

const MAX_DIGITS = 12;

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "Error";
  const rounded = Number(value.toPrecision(10));
  const text = String(rounded);
  return text.length > MAX_DIGITS ? rounded.toExponential(6) : text;
}

function calculate(left: number, right: number, operator: Operator): number {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "×":
      return left * right;
    case "÷":
      return right === 0 ? NaN : left / right;
  }
}

function errorState(message: string): CalculatorState {
  return { ...INITIAL_STATE, display: "Error", expression: message };
}

function reducer(state: CalculatorState, action: CalculatorAction): CalculatorState {
  const { display, previous, operator, waitingForOperand, overwrite } = state;

  switch (action.type) {
    case "digit": {
      if (display === "Error") {
        return { ...INITIAL_STATE, display: action.value };
      }
      if (overwrite) {
        return {
          ...INITIAL_STATE,
          display: action.value,
          expression: "",
        };
      }
      if (waitingForOperand) {
        return { ...state, display: action.value, waitingForOperand: false };
      }
      const digitCount = display.replace(/[-.]/g, "").length;
      if (digitCount >= MAX_DIGITS) return state;
      if (display === "0") {
        return { ...state, display: action.value };
      }
      return { ...state, display: display + action.value };
    }

    case "decimal": {
      if (display === "Error") {
        return { ...INITIAL_STATE, display: "0." };
      }
      if (overwrite) {
        return { ...INITIAL_STATE, display: "0." };
      }
      if (waitingForOperand) {
        return { ...state, display: "0.", waitingForOperand: false };
      }
      if (display.includes(".")) return state;
      return { ...state, display: display + "." };
    }

    case "operator": {
      if (display === "Error") return INITIAL_STATE;

      const current = Number(display);
      if (previous !== null && operator !== null && !waitingForOperand && !overwrite) {
        const result = calculate(previous, current, operator);
        if (!Number.isFinite(result)) return errorState("Result is undefined");
        return {
          ...state,
          display: formatNumber(result),
          previous: result,
          operator: action.value,
          waitingForOperand: true,
          overwrite: false,
          expression: `${formatNumber(result)} ${action.value}`,
        };
      }

      const left = waitingForOperand && previous !== null ? previous : current;
      return {
        ...state,
        display: formatNumber(left),
        previous: left,
        operator: action.value,
        waitingForOperand: true,
        overwrite: false,
        expression: `${formatNumber(left)} ${action.value}`,
      };
    }

    case "equals": {
      if (display === "Error" || previous === null || operator === null) return state;
      const right = waitingForOperand ? previous : Number(display);
      const result = calculate(previous, right, operator);
      if (!Number.isFinite(result)) {
        return errorState(right === 0 && operator === "÷" ? "Cannot divide by zero" : "Result is undefined");
      }
      return {
        ...INITIAL_STATE,
        display: formatNumber(result),
        overwrite: true,
        expression: `${formatNumber(previous)} ${operator} ${formatNumber(right)} =`,
      };
    }

    case "clear":
      return INITIAL_STATE;

    case "backspace": {
      if (display === "Error" || overwrite || waitingForOperand) return INITIAL_STATE;
      if (display.length <= 1 || (display.length === 2 && display.startsWith("-"))) {
        return { ...state, display: "0" };
      }
      return { ...state, display: display.slice(0, -1) };
    }

    case "toggleSign": {
      if (display === "Error" || display === "0") return state;
      const toggled = display.startsWith("-") ? display.slice(1) : `-${display}`;
      return {
        ...state,
        display: toggled,
        waitingForOperand: false,
        overwrite: false,
      };
    }

    case "percent": {
      if (display === "Error") return state;
      return {
        ...state,
        display: formatNumber(Number(display) / 100),
        waitingForOperand: false,
        overwrite: false,
      };
    }
  }
}

type KeyConfig = {
  label: string;
  ariaLabel?: string;
  variant: "digit" | "utility" | "operator";
  action: CalculatorAction;
  className?: string;
};

const KEYS: KeyConfig[] = [
  { label: "AC", ariaLabel: "All clear", variant: "utility", action: { type: "clear" } },
  { label: "⌫", ariaLabel: "Backspace", variant: "utility", action: { type: "backspace" } },
  { label: "%", ariaLabel: "Percent", variant: "utility", action: { type: "percent" } },
  { label: "÷", ariaLabel: "Divide", variant: "operator", action: { type: "operator", value: "÷" } },
  { label: "7", variant: "digit", action: { type: "digit", value: "7" } },
  { label: "8", variant: "digit", action: { type: "digit", value: "8" } },
  { label: "9", variant: "digit", action: { type: "digit", value: "9" } },
  { label: "×", ariaLabel: "Multiply", variant: "operator", action: { type: "operator", value: "×" } },
  { label: "4", variant: "digit", action: { type: "digit", value: "4" } },
  { label: "5", variant: "digit", action: { type: "digit", value: "5" } },
  { label: "6", variant: "digit", action: { type: "digit", value: "6" } },
  { label: "−", ariaLabel: "Subtract", variant: "operator", action: { type: "operator", value: "-" } },
  { label: "1", variant: "digit", action: { type: "digit", value: "1" } },
  { label: "2", variant: "digit", action: { type: "digit", value: "2" } },
  { label: "3", variant: "digit", action: { type: "digit", value: "3" } },
  { label: "+", ariaLabel: "Add", variant: "operator", action: { type: "operator", value: "+" } },
  { label: "±", ariaLabel: "Toggle sign", variant: "utility", action: { type: "toggleSign" } },
  { label: "0", variant: "digit", action: { type: "digit", value: "0" } },
  { label: ".", ariaLabel: "Decimal point", variant: "digit", action: { type: "decimal" } },
  {
    label: "=",
    ariaLabel: "Equals",
    variant: "operator",
    action: { type: "equals" },
    className: "bg-orange-500 hover:bg-orange-400 active:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-400",
  },
];

const VARIANT_STYLES: Record<KeyConfig["variant"], string> = {
  digit: "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300 dark:bg-zinc-800 dark:text-zinc-50 dark:hover:bg-zinc-700 dark:active:bg-zinc-600",
  utility: "bg-zinc-200 text-zinc-800 hover:bg-zinc-300 active:bg-zinc-400 dark:bg-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-600 dark:active:bg-zinc-500",
  operator: "bg-orange-600 text-white hover:bg-orange-500 active:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-400 dark:active:bg-orange-600",
};

function keyForEvent(key: string): CalculatorAction | null {
  if (/^[0-9]$/.test(key)) return { type: "digit", value: key };
  switch (key) {
    case ".":
      return { type: "decimal" };
    case "+":
      return { type: "operator", value: "+" };
    case "-":
      return { type: "operator", value: "-" };
    case "*":
      return { type: "operator", value: "×" };
    case "/":
      return { type: "operator", value: "÷" };
    case "%":
      return { type: "percent" };
    case "=":
    case "Enter":
      return { type: "equals" };
    case "Backspace":
      return { type: "backspace" };
    case "Escape":
    case "Delete":
    case "c":
    case "C":
      return { type: "clear" };
    default:
      return null;
  }
}

export default function Home() {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const action = keyForEvent(event.key);
      if (!action) return;
      event.preventDefault();
      dispatch(action);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeOperator = state.waitingForOperand ? state.operator : null;
  const displaySize =
    state.display.length > 10
      ? "text-3xl sm:text-4xl"
      : state.display.length > 7
        ? "text-4xl sm:text-5xl"
        : "text-5xl sm:text-6xl";

  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-zinc-50 p-4 font-sans dark:bg-black">
      <main className="w-full max-w-sm rounded-3xl border border-zinc-200 bg-white p-5 shadow-xl shadow-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-950 dark:shadow-black/40 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-sm font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
            Calculator
          </h1>
          <span className="text-xs text-zinc-400 dark:text-zinc-500">Keyboard enabled</span>
        </div>

        <div className="mb-5 flex min-h-32 flex-col items-end justify-end rounded-2xl bg-zinc-50 px-5 py-4 dark:bg-zinc-900/70">
          <div className="h-5 w-full truncate text-right text-sm text-zinc-500 dark:text-zinc-400">
            {state.expression}
          </div>
          <div
            aria-live="polite"
            className={`mt-2 w-full truncate text-right font-light tabular-nums tracking-tight ${displaySize} ${state.display === "Error" ? "text-red-500" : "text-zinc-950 dark:text-zinc-50"}`}
          >
            {state.display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
          {KEYS.map((key) => {
            const isActive = activeOperator !== null && key.label === activeOperator;
            return (
              <button
                key={key.label}
                type="button"
                aria-label={key.ariaLabel ?? key.label}
                aria-pressed={isActive ? true : undefined}
                onClick={() => dispatch(key.action)}
                className={`flex h-16 items-center justify-center rounded-2xl text-2xl font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:h-18 ${VARIANT_STYLES[key.variant]} ${isActive ? "ring-2 ring-white/80 dark:ring-zinc-950" : ""} ${key.className ?? ""}`}
              >
                {key.label}
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
