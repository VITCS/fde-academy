// From projects/06-pii-proxy/data/reasoning_eval.json (`make eval`, qwen3:4b via Ollama, temperature 0).
export const reasoning: { model: string; rows: { task: string; raw: string; redacted: string; tokens: string }[]; note: string } = {
  model: "qwen3:4b",
  rows: [
    { task: "Same card? (yes/no)", raw: "6/6", redacted: "3/6", tokens: "6/6" },
    { task: "How many different cards?", raw: "4/4", redacted: "0/4", tokens: "4/4" },
    { task: "Which payment was the Amex?", raw: "4/4", redacted: "0/4", tokens: "4/4" },
    { task: "Do the SSNs match?", raw: "4/4", redacted: "2/4", tokens: "4/4" },
    { task: "Echo the card (checked after restore)", raw: "4/4", redacted: "0/4", tokens: "4/4" },
    { task: "**All tasks**", raw: "22/22", redacted: "5/22", tokens: "22/22" },
  ],
  note: "Tokens matched raw values on every task: 22/22. Redaction's 5 passes were lucky guesses: with every card shown as [REDACTED CARD], the model answered \"no\" to every same-card question, \"yes\" to every SSN question, \"1\" to every count and \"none\" for the Amex, so it was right only when the guess happened to fit. In all four echo tasks the model copied the 36-character token exactly, so restoration produced the original card number. A small set (22 tasks, one 4B model), but the gap is not subtle.",
};
