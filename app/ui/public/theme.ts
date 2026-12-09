// Splits camelCase and letter->digit boundaries: textPrimary -> text-primary,
// surface0 -> surface-0. Hyphenated keys like gray-100 pass through unchanged.
function kebab(key: string): string {
  return key.replace(/([a-zA-Z])([A-Z0-9])/g, "$1-$2").toLowerCase();
}

function variableName(path: string[]): string {
  return `--${path.map(kebab).join("-")}`;
}

// Width breakpoints: one scale to edit, with Tailwind-style min/max variants
// generated below. Feature queries live in `media` too, so every media key in
// the app comes from this one place.
export const breakpoint = {
  sm: "30rem",
  lg: "60rem",
} as const;

type BreakpointMedia<T> = {
  [K in keyof T & string]: `@media (min-width: ${T[K] & string})`;
} & {
  [
    K in keyof T & string as `max${Capitalize<K>}`
  ]: `@media (max-width: calc(${T[K] & string} - 0.02px))`;
};

function breakpointQueries<T extends Record<string, string>>(
  breakpoints: T,
): BreakpointMedia<T> {
  return Object.fromEntries(
    Object.entries(breakpoints).flatMap(([key, value]) => [
      [key, `@media (min-width: ${value})`],
      [
        `max${key.charAt(0).toUpperCase()}${key.slice(1)}`,
        `@media (max-width: calc(${value} - 0.02px))`,
      ],
    ]),
  ) as BreakpointMedia<T>;
}

export const media = {
  ...breakpointQueries(breakpoint),
  pointerCoarse: "@media (pointer: coarse)",
  forcedColors: "@media (forced-colors: active)",
  scriptingNone: "@media (scripting: none)",
} as const;

// `palette` is the single hand-maintained tree, named after Tailwind's scales:
// color shades, a numeric spacing scale, t-shirt radius sizes, and rem-based
// metrics (1rem = 16px, 0.25rem per spacing step). Everything else derives from
// it, so there is no second name tree to keep in sync.
export const palette = {
  color: {
    white: "#ffffff",
    "gray-100": "#f5f7fa",
    "gray-200": "#dee2e6",
    "gray-500": "#767676",
    "gray-600": "#596069",
    "gray-900": "#20242a",
    "blue-600": "#0b57d0",
    "red-600": "#b3261e",
  },
  font: {
    family: {
      base: 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif',
    },
    lineHeight: {
      tight: "1.2",
      normal: "1.5",
    },
    letterSpacing: {
      tight: "-0.02em",
    },
    weight: {
      semibold: "600",
    },
    underlineOffset: "0.1875rem",
    controlSize: `max(var(${variableName(["font", "size", "base"])}), 1em)`,
    size: {
      xs: "0.875rem",
      sm: "0.9375rem",
      base: "1rem",
      lg: "1.5rem",
      xl: "1.75rem",
      "2xl": "2rem",
    },
  },
  spacing: {
    "0.5": "0.125rem",
    "1.5": "0.375rem",
    "2": "0.5rem",
    "3": "0.75rem",
    "4": "1rem",
    "5": "1.25rem",
    "6": "1.5rem",
    "8": "2rem",
    "12": "3rem",
  },
  border: {
    width: "1px",
  },
  radius: {
    sm: "0.375rem",
    md: "0.5rem",
    lg: "1rem",
  },
  control: {
    "12": "3rem",
  },
  ring: {
    color: `var(${variableName(["color", "blue-600"])})`,
    width: "0.1875rem",
    offset: "0.125rem",
  },
} as const;

// Mirror the runtime kebab conversion at the type level so generated names and
// refs keep their exact literals (theme.font.family.base is
// 'var(--font-family-base)', not the broad 'var(--${string})').
type UppercaseLetters =
  | "A"
  | "B"
  | "C"
  | "D"
  | "E"
  | "F"
  | "G"
  | "H"
  | "I"
  | "J"
  | "K"
  | "L"
  | "M"
  | "N"
  | "O"
  | "P"
  | "Q"
  | "R"
  | "S"
  | "T"
  | "U"
  | "V"
  | "W"
  | "X"
  | "Y"
  | "Z";
type Digits = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

type Kebab<S extends string> = S extends `${infer A}${infer B}${infer Rest}`
  ? A extends UppercaseLetters | Lowercase<UppercaseLetters>
    ? B extends UppercaseLetters | Digits
      ? `${Lowercase<A>}-${Lowercase<B>}${Kebab<Rest>}`
      : `${Lowercase<A>}${Kebab<`${B}${Rest}`>}`
    : `${A}${Kebab<`${B}${Rest}`>}`
  : Lowercase<S>;

type NameTree<T, Prefix extends string = "--"> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${Kebab<K>}`
    : NameTree<T[K], `${Prefix}${Kebab<K>}-`>;
};

// Derive the var name from each path, e.g. color.text-primary ->
// '--color-text-primary' and font.size.xs -> '--font-size-xs'.
function toVarNames<T extends Record<string, unknown>>(
  values: T,
  path: string[],
): NameTree<T> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      typeof value === "string"
        ? variableName([...path, key])
        : toVarNames(value as Record<string, unknown>, [...path, key]),
    ]),
  ) as NameTree<T>;
}

export const varName = toVarNames(palette, []);

// Pair each value leaf with its derived name so css() can declare the custom
// properties without any name or value hardcoded at the call site.
function toVariableEntries(
  values: Record<string, unknown>,
  names: Record<string, unknown>,
): [string, string][] {
  return Object.entries(values).flatMap(([key, value]) => {
    let name = names[key] as string | Record<string, unknown>;
    return typeof value === "string"
      ? [[name as string, value] as [string, string]]
      : toVariableEntries(
          value as Record<string, unknown>,
          name as Record<string, unknown>,
        );
  });
}

export const cssVariables: Record<string, string> = Object.fromEntries(
  toVariableEntries(palette, varName as Record<string, unknown>),
);

type Refs<T> = {
  [K in keyof T]: T[K] extends string ? `var(${T[K]})` : Refs<T[K]>;
};

function toRefs(names: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(names).map(([key, value]) => [
      key,
      typeof value === "string"
        ? `var(${value})`
        : toRefs(value as Record<string, unknown>),
    ]),
  );
}

export const theme = toRefs(varName as Record<string, unknown>) as Refs<
  NameTree<typeof palette>
>;

// Only mode-specific overrides remain literal. document.tsx passes this object
// to css() to declare the custom properties on <html>.
export const rootStyleValues = {
  ...cssVariables,
  [media.pointerCoarse]: { [varName.control["12"]]: "3.25rem" },
  [media.forcedColors]: {
    [varName.color["gray-200"]]: "Canvas",
    [varName.color["gray-100"]]: "Canvas",
    [varName.color.white]: "Canvas",
    [varName.color["gray-900"]]: "CanvasText",
    [varName.color["gray-600"]]: "CanvasText",
    [varName.color["gray-500"]]: "ButtonBorder",
    [varName.color["blue-600"]]: "LinkText",
    [varName.color["red-600"]]: "CanvasText",
    [varName.ring.color]: "Highlight",
  },
  colorScheme: "light",
};
