(() => {
  const occasions = ["上課", "面試", "聚餐", "旅行", "約會"];
  const root = document.createElement("div");
  root.id = "assistantRoot";
  root.innerHTML = `
    <section class="assistant-panel" id="assistantPanel" role="dialog" aria-modal="false" aria-labelledby="assistantTitle" hidden>
      <header class="assistant-header">
        <div class="assistant-avatar" aria-hidden="true">✦</div>
        <div class="assistant-heading"><strong id="assistantTitle">Style Me 穿搭助理</strong><span>穿搭與衣櫃管理</span></div>
        <button class="assistant-close" id="assistantClose" type="button" aria-label="關閉助理">×</button>
      </header>
      <p class="assistant-mode">本機助理：依目前衣櫃和偏好整理提案；不會呼叫 Gemini，衣物照片保存在此裝置。</p>
      <div class="assistant-messages" id="assistantMessages" aria-live="polite" aria-relevant="additions"></div>
      <div class="assistant-prompts" aria-label="快速操作">
        <button type="button" data-assistant-prompt="推薦面試穿搭">推薦面試穿搭</button>
        <button type="button" data-assistant-prompt="查看我的衣櫃">查看衣櫃</button>
        <button type="button" data-assistant-prompt="查看收藏">查看收藏</button>
        <button type="button" data-assistant-prompt="我的穿搭設定">穿搭設定</button>
      </div>
      <form class="assistant-form" id="assistantForm">
        <label class="visually-hidden" for="assistantInput">輸入要查詢的衣物或穿搭需求</label>
        <input id="assistantInput" name="message" maxlength="180" autocomplete="off" placeholder="例如：找森林綠外套" required>
        <button type="submit" aria-label="送出訊息">送出</button>
      </form>
    </section>
    <button class="assistant-toggle" id="assistantToggle" type="button" aria-expanded="false" aria-controls="assistantPanel" aria-label="開啟 Style Me 穿搭助理">
      <span class="assistant-toggle-icon" aria-hidden="true">✦</span><span>穿搭助理</span>
    </button>`;
  document.body.append(root);

  const panel = root.querySelector("#assistantPanel");
  const toggle = root.querySelector("#assistantToggle");
  const close = root.querySelector("#assistantClose");
  const messages = root.querySelector("#assistantMessages");
  const form = root.querySelector("#assistantForm");
  const input = root.querySelector("#assistantInput");
  let greeted = false;

  function addMessage(role, text) {
    const row = document.createElement("div");
    row.className = "assistant-message " + role;
    const bubble = document.createElement("p");
    bubble.textContent = text;
    row.append(bubble);
    messages.append(row);
    messages.scrollTop = messages.scrollHeight;
  }

  function openAssistant() {
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.classList.add("is-open");
    if (!greeted) {
      addMessage("assistant", "你好！我是你的穿搭助理，可以查看衣櫃、收藏與偏好，也能依場合整理本機提案。試著輸入「推薦上課穿搭」或「找外套」。");
      greeted = true;
    }
    input.focus();
  }

  function closeAssistant() {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.classList.remove("is-open");
    toggle.focus();
  }

  function goTo(page) {
    const button = [...document.querySelectorAll("[data-page]")].find(item => item.dataset.page === page);
    if (button) button.click();
  }

  function currentWardrobe() {
    return [...document.querySelectorAll("#page .clothing")].map(card => ({
      name: card.querySelector(".card-info strong")?.textContent?.trim() || "未命名單品",
      details: card.querySelector(".card-info p")?.textContent?.trim() || ""
    }));
  }

  function searchWardrobe(text) {
    const term = text.replace(/^(請問|請|幫我|可以)?/g, "")
      .replace(/(找|搜尋|查找|查詢|查|看看|查看|有沒有|有哪些|我有|衣櫃裡|衣櫃|衣服|衣物|單品|我的|的|嗎|呢|？|\?)/g, "")
      .trim();
    goTo("wardrobe");
    const search = document.querySelector("#page #search");
    if (search && term) {
      search.value = term;
      search.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const items = currentWardrobe();
    if (!term) return items.length ? `你的衣櫃有 ${items.length} 件單品：${items.slice(0, 5).map(x => x.name).join("、")}。我已打開衣櫃。` : "衣櫃目前沒有單品，我已打開衣櫃頁面。";
    return items.length ? `找到 ${items.length} 件符合「${term}」的單品：${items.map(x => x.name).join("、")}。` : `衣櫃裡沒有找到「${term}」，可以試試分類或顏色。`;
  }

  function summarizeWardrobe() {
    goTo("wardrobe");
    const items = currentWardrobe();
    const categories = {};
    items.forEach(item => {
      const category = item.details.split(" · ")[0] || "其他";
      categories[category] = (categories[category] || 0) + 1;
    });
    const breakdown = Object.entries(categories).map(([category, count]) => `${category} ${count} 件`).join("、");
    return items.length ? `你的衣櫃共有 ${items.length} 件單品${breakdown ? "，" + breakdown : ""}。我已打開衣櫃，方便你繼續編輯。` : "你的衣櫃目前是空的，我已打開衣櫃頁面。";
  }

  function summarizeSaved() {
    goTo("saved");
    const cards = [...document.querySelectorAll("#page .saved-grid .card")];
    const title = cards.slice(0, 3).map(card => card.querySelector(".card-title strong")?.textContent?.trim()).filter(Boolean);
    return cards.length ? `你收藏了 ${cards.length} 套搭配${title.length ? "，例如：" + title.join("、") : ""}。我已打開收藏。` : "目前還沒有收藏搭配。我已打開收藏頁，你可以從今日穿搭按愛心保存。";
  }

  function showPreferences() {
    goTo("settings");
    const style = document.querySelector('#page [name="style"]')?.value || "尚未設定";
    const colors = document.querySelector('#page [name="colors"]')?.value || "尚未設定";
    const city = document.querySelector('#page [name="city"]')?.value || "尚未設定";
    return `目前偏好是 ${style}，常穿顏色為 ${colors}，預設城市是 ${city}。我已打開設定頁，可直接修改。`;
  }

  function recommend(text) {
    const selected = occasions.find(item => text.includes(item)) || "上課";
    goTo("today");
    const chip = [...document.querySelectorAll("#page [data-occ]")].find(item => item.dataset.occ === selected);
    if (chip) chip.click();
    const cards = [...document.querySelectorAll("#page .outfits .card")].slice(0, 3);
    const suggestions = cards.map((card, index) => {
      const title = card.querySelector(".card-title strong")?.textContent?.trim() || `搭配 ${index + 1}`;
      const items = [...card.querySelectorAll(".items .item")].map(item => item.textContent.trim()).slice(0, 4);
      return `${title}${items.length ? "：" + items.join("、") : ""}`;
    });
    return suggestions.length
      ? `已切換到「${selected}」情境。這是依你目前衣櫃整理的本機提案：\n${suggestions.join("\n")}\n你可以在頁面上收藏或替換單品。`
      : `我已切換到「${selected}」穿搭頁面；先新增衣物，我就能依你的衣櫃整理提案。`;
  }

  function respond(text) {
    if (/收藏|喜歡的搭配/.test(text)) return summarizeSaved();
    if (/設定|風格|偏好|常穿顏色|預設城市/.test(text)) return showPreferences();
    if (/推薦|穿搭|搭配|穿什麼/.test(text)) return recommend(text);
    if (/找|搜尋|查找|查詢|有沒有|有哪些/.test(text)) return searchWardrobe(text);
    if (/衣櫃|衣物|單品|整理/.test(text)) return summarizeWardrobe();
    if (/登入|帳號|同步/.test(text)) {
      const account = document.querySelector("#loginLabel")?.textContent?.trim() || "訪客體驗";
      const status = document.querySelector("#dataStatus")?.textContent?.trim() || "本機資料";
      return `目前是「${account}」，資料狀態：${status}。照片仍保存在此裝置。`;
    }
    return "我可以幫你推薦場合穿搭、搜尋衣物、整理衣櫃、查看收藏或檢視穿搭設定。你可以直接輸入需求。";
  }

  function submit(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    addMessage("user", clean);
    input.value = "";
    addMessage("assistant", respond(clean));
  }

  toggle.addEventListener("click", () => panel.hidden ? openAssistant() : closeAssistant());
  close.addEventListener("click", closeAssistant);
  form.addEventListener("submit", event => {
    event.preventDefault();
    submit(input.value);
  });
  root.addEventListener("click", event => {
    const prompt = event.target.closest("[data-assistant-prompt]");
    if (prompt) submit(prompt.dataset.assistantPrompt);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) closeAssistant();
  });
})();
