// Shared joke interactions for the ad landing pages: the CTA dodges the
// first tap, the second pays out with an emoji burst, later taps taunt.
const EMOJI = ["🍺", "", "💋", "🎰", "💎", "🎟", "", "💸"];

const btn = document.querySelector(".cta");

if (btn) {
  const close = document.createElement("button");
  close.type = "button";
  close.className = "spam-close";
  close.setAttribute("aria-label", "Закрыть рекламу");
  close.textContent = "✕";
  close.addEventListener("click", () => {
    if (
      document.referrer &&
      new URL(document.referrer).origin === location.origin &&
      history.length > 1
    )
      history.back();
    else location.replace("../");
  });
  document.body.prepend(close);
  const style = document.createElement("style");
  style.textContent = `
    body {padding-top:48px;overflow-x:hidden;}
    .spam-close{
      position:fixed;top:calc(env(safe-area-inset-top) + 6px);right:max(10px,env(safe-area-inset-right));z-index:20;
      box-sizing:border-box;width:44px;height:44px;
      color:#fff;background:#b72420;border:2px outset #ddd;
      font:700 19px/1 Tahoma,sans-serif;touch-action:manipulation;
    }
    .spam-toast {
      position: fixed;
      left: 12px;
      top:calc(env(safe-area-inset-top) + 6px);
      right:calc(max(10px,env(safe-area-inset-right)) + 50px);
      pointer-events:none;margin:0;
      background: #171114;
      color: #fff;
      border: 2px solid #fff;
      padding: 10px 12px;
      font: 700 14px Tahoma, Verdana, sans-serif;
      text-align: center;
      z-index: 10;
    }
    .spam-spark {
      position: fixed;
      font-size: 28px;
      pointer-events: none;
      z-index: 11;
      animation: spam-fly 1s ease-out forwards;
    }
    @keyframes spam-fly {
      from {
        transform: translate(0, 0) scale(0.6);
        opacity: 1;
      }
      to {
        transform: translate(var(--dx), var(--dy)) scale(1.4);
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .spam-spark {
        animation: none;
        opacity: 0;
      }
    }
  `;
  document.head.append(style);

  let taps = 0;
  let toastTimer = 0;

  function toast(text) {
    let el = document.querySelector(".spam-toast");
    if (!el) {
      el = document.createElement("p");
      el.className = "spam-toast";
      document.body.append(el);
    }
    el.textContent = text;
    el.style.removeProperty("top");
    el.style.removeProperty("bottom");
    if (
      btn.getBoundingClientRect().top <
      el.getBoundingClientRect().bottom + 10
    ) {
      el.style.top = "auto";
      el.style.bottom = "calc(env(safe-area-inset-bottom) + 10px)";
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 2200);
  }

  function burst() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const x = window.innerWidth / 2;
    const y = window.innerHeight / 2;
    for (let i = 0; i < 14; i++) {
      const spark = document.createElement("span");
      spark.className = "spam-spark";
      spark.textContent = EMOJI[i % EMOJI.length];
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      spark.style.setProperty(
        "--dx",
        `${Math.round((Math.random() * 2 - 1) * 240)}px`,
      );
      spark.style.setProperty(
        "--dy",
        `${Math.round((Math.random() * 2 - 1) * 240)}px`,
      );
      spark.addEventListener("animationend", () => spark.remove());
      document.body.append(spark);
    }
  }

  const TAUNTS = [
    "Ещё раз? Наглость — первый шаг 😏",
    "Приз уже твой, но покрутить можно 😌",
    "Стой, продавец спит 😴",
  ];

  btn.addEventListener("click", () => {
    taps++;
    if (taps === 1) {
      btn.style.transform = `translate(${Math.round(
        Math.random() * 40 - 20,
      )}px, ${Math.round(Math.random() * 20 - 10)}px) rotate(${Math.round(
        Math.random() * 8 - 4,
      )}deg)`;
      toast(btn.dataset.dodge ?? "Не тереби! 😤");
      return;
    }
    if (taps === 2) {
      burst();
      toast(btn.dataset.win ?? "ЗАБРАЛ! 🎉");
      return;
    }
    toast(TAUNTS[taps % TAUNTS.length]);
  });
}
