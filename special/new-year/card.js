const assetUrl = (name) => new URL(`./assets/${name}`, import.meta.url).href;
let stylesReady;

function loadStyles() {
  if (!stylesReady) {
    stylesReady = new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("./style.css", import.meta.url).href;
      link.onload = resolve;
      link.onerror = () => {
        link.remove();
        stylesReady = null;
        reject(new Error("New Year stylesheet failed to load"));
      };
      document.head.append(link);
    });
  }
  return stylesReady;
}

export async function createNewYearCard() {
  const sheep = new Image();
  sheep.src = assetUrl("sheep.png");
  await Promise.all([loadStyles(), sheep.decode().catch(() => {})]);
  if (document.fonts) {
    await Promise.race([
      document.fonts.load('30px "SnowVillage New Year Brush"').catch(() => {}),
      new Promise((resolve) => window.setTimeout(resolve, 2000)),
    ]);
  }

  const dialog = document.createElement("dialog");
  dialog.className = "nyp-dialog";
  dialog.setAttribute("aria-labelledby", "nyp-title");
  dialog.setAttribute("aria-describedby", "nyp-message");
  dialog.setAttribute("lang", "ja");
  dialog.innerHTML = `
    <article class="nyp-card">
      <button class="nyp-close" type="button" aria-label="年賀状を閉じる" autofocus>×</button>
      <div class="nyp-topline">
        <div class="nyp-edition"><span class="nyp-year">2027</span><span class="nyp-zodiac" aria-label="未年">未</span></div>
        <span class="nyp-date">令和九年　元旦</span>
      </div>
      <div class="nyp-body">
        <div class="nyp-art">
          <div class="nyp-sun" aria-hidden="true"></div>
          <img class="nyp-sheep" src="${assetUrl("sheep.png")}" alt="柔らかな毛並みの羊を描いた水墨画" width="1399" height="1124" />
          <span class="nyp-art-caption" aria-hidden="true">穏やかに、豊かに。</span>
        </div>
        <div class="nyp-words">
          <h2 id="nyp-title" class="nyp-title">
            <span class="nyp-ink" style="--nyp-delay: 180ms; --nyp-duration: 1400ms">あけまして</span>
            <span class="nyp-ink" style="--nyp-delay: 1000ms; --nyp-duration: 2200ms">おめでとうございます</span>
          </h2>
          <p id="nyp-message" class="nyp-message">
            <span class="nyp-ink" style="--nyp-delay: 2600ms">本年もSnowVillageを</span>
            <span class="nyp-ink" style="--nyp-delay: 2850ms">よろしくお願いいたします。</span>
            <span class="nyp-ink" style="--nyp-delay: 3200ms">コミュニティとともに、</span>
            <span class="nyp-ink" style="--nyp-delay: 3450ms">皆様のデータ基盤が</span>
            <span class="nyp-ink" style="--nyp-delay: 3700ms">より豊かに発展する一年となりますよう、</span>
            <span class="nyp-ink" style="--nyp-delay: 3950ms">心よりお祈り申し上げます。</span>
          </p>
        </div>
      </div>
      <div class="nyp-bottomline">
        <img class="nyp-wordmark" src="${new URL("../../images/brand/logo-wordmark.png", import.meta.url).href}" alt="SnowVillage" width="2048" height="406" />
        <div class="nyp-actions">
          <button class="nyp-replay" type="button">もう一度再生</button>
          <button class="nyp-continue" type="button">サイトを見る</button>
        </div>
      </div>
    </article>`;

  let previousFocus;
  let previousOverflow;
  let locked = false;

  function restorePage() {
    if (!locked) return;
    document.body.style.overflow = previousOverflow;
    locked = false;
    if (previousFocus?.isConnected && typeof previousFocus.focus === "function") {
      previousFocus.focus({ preventScroll: true });
    }
  }

  function replay() {
    dialog.classList.remove("nyp-playing");
    void dialog.offsetWidth;
    dialog.classList.add("nyp-playing");
  }

  dialog.querySelector(".nyp-close").addEventListener("click", () => dialog.close());
  dialog.querySelector(".nyp-continue").addEventListener("click", () => dialog.close());
  dialog.querySelector(".nyp-replay").addEventListener("click", replay);
  dialog.addEventListener("close", restorePage);
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  return {
    open() {
      previousFocus = document.activeElement;
      previousOverflow = document.body.style.overflow;
      document.body.append(dialog);
      dialog.showModal();
      document.body.style.overflow = "hidden";
      locked = true;
      replay();
    },
    destroy() {
      if (dialog.open) dialog.close();
      restorePage();
      dialog.remove();
    },
  };
}
