export const BAR_STYLE = `
  * { box-sizing: border-box; font: 500 14px/1.4 system-ui, "Segoe UI", sans-serif; }
  #bar {
    position: fixed; display: none; width: max-content; max-width: 300px; padding: 5px;
    background: #20232e; color: #fff; border-radius: 11px; box-shadow: 0 6px 24px #0004;
  }
  #bar.on { display: block; animation: in 0.12s ease; }
  @keyframes in { from { opacity: 0; transform: translateY(4px); } }
  @media (prefers-reduced-motion: reduce) { #bar.on { animation: none; } }
  .row { display: flex; align-items: center; }
  .end { justify-content: flex-end; }
  button {
    height: 34px; padding: 0 10px; border: 0; border-radius: 7px;
    background: none; color: #fff; cursor: pointer;
  }
  button:hover { background: #ffffff1f; }
  button:focus-visible { outline: 2px solid #a9b6ff; }
  .color { display: grid; place-items: center; width: 32px; padding: 0; }
  .color::before {
    content: ""; width: 18px; height: 18px; border-radius: 50%; background: var(--color);
  }
  .color[aria-pressed="true"]::before { box-shadow: 0 0 0 2px #20232e, 0 0 0 4px #fff; }
  .save, .save:hover { background: #a9b6ff; color: #161a33; font-weight: 650; }
  textarea {
    display: block; width: 280px; height: 84px; margin: 3px; padding: 9px; resize: vertical;
    border: 0; border-radius: 7px; outline: 0; background: #ffffff17; color: #fff;
  }
  textarea::placeholder { color: #b9bdca; }
  #message {
    position: fixed; right: 20px; bottom: 20px; display: none; max-width: 320px;
    padding: 11px 15px; background: #20232e; color: #fff; border-radius: 10px;
  }
`;
