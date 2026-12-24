const flag = Math.random() > 0.5;

export const tokens = {
  primary: "bg-blue-500 text-white",
  ghost: "bg-transparent",
  choice: flag ? "p-a" : "p-b",
};

const base = { a: "p-base" };

export const spreadTokens = {
  ...base,
  a: "p-spread",
};

export const computedTokens = {
  ["x"]: "p-computed",
};
