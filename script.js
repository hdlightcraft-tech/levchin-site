document.addEventListener("pointerdown", () => {
  document.documentElement.classList.add("pointer-navigation");
}, true);
document.addEventListener("keydown", () => {
  document.documentElement.classList.remove("pointer-navigation");
}, true);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mainContent = document.querySelector("main");
if (mainContent) {
  mainContent.id ||= "main-content";
  const skipLink = document.createElement("a");
  skipLink.className = "skip-link";
  skipLink.href = `#${mainContent.id}`;
  Object.assign(skipLink.dataset, {
    fr: "Aller au contenu", en: "Skip to content", es: "Ir al contenido",
    de: "Zum Inhalt", it: "Vai al contenuto", pt: "Ir para o conteúdo",
    ja: "本文へ移動", ko: "본문으로 이동", zh: "跳至正文"
  });
  skipLink.textContent = skipLink.dataset[document.documentElement.lang] || skipLink.dataset.fr;
  document.body.prepend(skipLink);
}
const revealObserver = "IntersectionObserver" in window ? new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.01 }
) : null;

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

window.addEventListener("load", () => {
  if (!window.location.hash) {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
});

document.querySelectorAll(".reveal").forEach((element) => {
  if (revealObserver && !reducedMotion.matches && element.getBoundingClientRect().top >= innerHeight) {
    element.classList.add("will-reveal");
    revealObserver.observe(element);
  }
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const targetId = link.getAttribute("href");
    const target = targetId.length > 1 ? document.getElementById(targetId.slice(1)) : null;

    if (!target) {
      return;
    }

    event.preventDefault();
    target.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
    if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });
});

function stripImageTitles(root = document) {
  root.querySelectorAll("img, picture").forEach((element) => {
    element.removeAttribute("title");
    element.removeAttribute("aria-label");

    if (element instanceof HTMLImageElement) {
      element.draggable = false;
    }
  });
}

stripImageTitles();



document.addEventListener("dragstart", (event) => {
  if (event.target.closest?.("img, picture, .story-visual, .story-media")) {
    event.preventDefault();
  }
});

document.addEventListener("contextmenu", (event) => {
  if (event.target.closest?.("img, picture, .story-visual, .story-media")) {
    event.preventDefault();
  }
});

document.addEventListener("selectstart", (event) => {
  if (event.target.closest?.("img, picture, .story-visual, .story-media")) {
    event.preventDefault();
  }
});

const imageProtectionObserver = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    mutation.addedNodes.forEach((node) => {
      if (!(node instanceof HTMLElement)) {
        return;
      }

      if (node.matches("img, picture")) {
        stripImageTitles(node.parentElement || node);
      } else if (node.querySelector("img, picture")) {
        stripImageTitles(node);
      }
    });
  });
});

imageProtectionObserver.observe(document.body, {
  childList: true,
  subtree: true
});

const languageSelect = document.querySelector("[data-language-select]");
// Browsers can deny storage access; language changes must still work in memory.
const languageStorage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Session-only preference. */ }
  }
};
const savedLanguage = languageStorage.get("levchin-language");
const dismissedLanguageSuggestion = languageStorage.get("levchin-language-suggestion-dismissed");
const supportedLanguages = ["fr", "en", "es", "de", "it", "pt", "ja", "ko", "zh"];
const languageDisplayNames = {
  fr: "Français",
  en: "English",
  es: "Español",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  ja: "日本語",
  ko: "한국어",
  zh: "中文"
};
const phoneSearchPlaceholders = {
  fr: "Rechercher un pays ou un indicatif",
  en: "Search a country or dialing code",
  es: "Buscar un país o prefijo",
  de: "Land oder Vorwahl suchen",
  it: "Cerca un paese o prefisso",
  pt: "Pesquisar país ou indicativo",
  ja: "国名または国番号を検索",
  ko: "국가 또는 국가번호 검색",
  zh: "搜索国家或区号"
};
const phoneCountryEntries = [
  { region: "FR", dial: "+33" }, { region: "BE", dial: "+32" }, { region: "CH", dial: "+41" },
  { region: "LU", dial: "+352" }, { region: "MC", dial: "+377" }, { region: "AD", dial: "+376" },
  { region: "ES", dial: "+34" }, { region: "PT", dial: "+351" }, { region: "IT", dial: "+39" },
  { region: "SM", dial: "+378" }, { region: "VA", dial: "+379" }, { region: "DE", dial: "+49" },
  { region: "AT", dial: "+43" }, { region: "NL", dial: "+31" }, { region: "GB", dial: "+44" },
  { region: "IE", dial: "+353" }, { region: "DK", dial: "+45" }, { region: "SE", dial: "+46" },
  { region: "NO", dial: "+47" }, { region: "FI", dial: "+358" }, { region: "IS", dial: "+354" },
  { region: "PL", dial: "+48" }, { region: "CZ", dial: "+420" }, { region: "SK", dial: "+421" },
  { region: "HU", dial: "+36" }, { region: "RO", dial: "+40" }, { region: "BG", dial: "+359" },
  { region: "GR", dial: "+30" }, { region: "HR", dial: "+385" }, { region: "SI", dial: "+386" },
  { region: "RS", dial: "+381" }, { region: "BA", dial: "+387" }, { region: "ME", dial: "+382" },
  { region: "MK", dial: "+389" }, { region: "AL", dial: "+355" }, { region: "XK", dial: "+383" },
  { region: "EE", dial: "+372" }, { region: "LV", dial: "+371" }, { region: "LT", dial: "+370" },
  { region: "UA", dial: "+380" }, { region: "MD", dial: "+373" }, { region: "RU", dial: "+7" },
  { region: "TR", dial: "+90" }, { region: "CY", dial: "+357" }, { region: "MT", dial: "+356" },
  { region: "US_CA", dial: "+1", aliases: "etats unis etatsunis etat unis usa us united states america amerique canada" }, { region: "MX", dial: "+52" },
  { region: "BR", dial: "+55" }, { region: "AR", dial: "+54" }, { region: "CL", dial: "+56" },
  { region: "CO", dial: "+57" }, { region: "PE", dial: "+51" }, { region: "UY", dial: "+598" },
  { region: "PY", dial: "+595" }, { region: "BO", dial: "+591" }, { region: "EC", dial: "+593" },
  { region: "VE", dial: "+58" }, { region: "CR", dial: "+506" }, { region: "PA", dial: "+507" },
  { region: "DO", dial: "+1-809" }, { region: "CU", dial: "+53" }, { region: "JM", dial: "+1-876" },
  { region: "GT", dial: "+502" }, { region: "HN", dial: "+504" }, { region: "SV", dial: "+503" },
  { region: "NI", dial: "+505" }, { region: "PR", dial: "+1-787" }, { region: "BS", dial: "+1-242" },
  { region: "MA", dial: "+212" }, { region: "DZ", dial: "+213" }, { region: "TN", dial: "+216" },
  { region: "EG", dial: "+20" }, { region: "LY", dial: "+218" }, { region: "SN", dial: "+221" },
  { region: "CI", dial: "+225" }, { region: "GH", dial: "+233" }, { region: "NG", dial: "+234" },
  { region: "CM", dial: "+237" }, { region: "ET", dial: "+251" }, { region: "KE", dial: "+254" },
  { region: "TZ", dial: "+255" }, { region: "UG", dial: "+256" }, { region: "RW", dial: "+250" },
  { region: "ZA", dial: "+27" }, { region: "NA", dial: "+264" }, { region: "BW", dial: "+267" },
  { region: "ZM", dial: "+260" }, { region: "ZW", dial: "+263" }, { region: "MZ", dial: "+258" },
  { region: "AO", dial: "+244" }, { region: "MG", dial: "+261" }, { region: "MU", dial: "+230" },
  { region: "RE", dial: "+262" }, { region: "AE", dial: "+971" }, { region: "SA", dial: "+966" },
  { region: "QA", dial: "+974" }, { region: "KW", dial: "+965" }, { region: "BH", dial: "+973" },
  { region: "OM", dial: "+968" }, { region: "JO", dial: "+962" }, { region: "LB", dial: "+961" },
  { region: "IL", dial: "+972" }, { region: "IQ", dial: "+964" }, { region: "IR", dial: "+98" },
  { region: "IN", dial: "+91" }, { region: "PK", dial: "+92" }, { region: "BD", dial: "+880" },
  { region: "LK", dial: "+94" }, { region: "NP", dial: "+977" }, { region: "CN", dial: "+86" },
  { region: "HK", dial: "+852" }, { region: "MO", dial: "+853" }, { region: "TW", dial: "+886" },
  { region: "JP", dial: "+81" }, { region: "KR", dial: "+82" }, { region: "SG", dial: "+65" },
  { region: "MY", dial: "+60" }, { region: "TH", dial: "+66" }, { region: "VN", dial: "+84" },
  { region: "ID", dial: "+62" }, { region: "PH", dial: "+63" }, { region: "KH", dial: "+855" },
  { region: "LA", dial: "+856" }, { region: "MM", dial: "+95" }, { region: "AU", dial: "+61" },
  { region: "NZ", dial: "+64" }, { region: "FJ", dial: "+679" }, { region: "PF", dial: "+689" }
];
const phoneRegionFallbackNames = {
  fr: { XK: "Kosovo", US_CA: "États-Unis / Canada" },
  en: { XK: "Kosovo", US_CA: "United States / Canada" },
  es: { XK: "Kosovo", US_CA: "Estados Unidos / Canadá" },
  de: { XK: "Kosovo", US_CA: "Vereinigte Staaten / Kanada" },
  it: { XK: "Kosovo", US_CA: "Stati Uniti / Canada" },
  pt: { XK: "Kosovo", US_CA: "Estados Unidos / Canadá" },
  ja: { XK: "コソボ" },
  ko: { XK: "코소보" },
  zh: { XK: "科索沃" }
};
const phoneRegionDisplayNames = {
  fr: { US_CA: "États-Unis / Canada" },
  en: { US_CA: "United States / Canada" },
  es: { US_CA: "Estados Unidos / Canadá" },
  de: { US_CA: "Vereinigte Staaten / Kanada" },
  it: { US_CA: "Stati Uniti / Canada" },
  pt: { US_CA: "Estados Unidos / Canadá" },
  ja: { US_CA: "アメリカ合衆国 / カナダ" },
  ko: { US_CA: "미국 / 캐나다" },
  zh: { US_CA: "美国 / 加拿大" }
};
const receiptLanguage = location.hash === "#inscription-confirmee" ? new URLSearchParams(location.search).get("lang") : null;
let currentLanguage = document.documentElement.lang || "fr";
let languageCustomButton;
let languageCustomOptions = [];
let languageCustomLabel;
const enhancedSelects = [];

function normalizeLanguage(value) {
  if (!value) {
    return null;
  }

  const shortCode = value.toLowerCase().split("-")[0];
  return supportedLanguages.includes(shortCode) ? shortCode : null;
}

function normalizeSearchValue(value) {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`-]/g, " ")
    .replace(/[^a-z0-9+ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshteinDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const matrix = Array.from({ length: rows }, () => Array(cols).fill(0));

  for (let i = 0; i < rows; i += 1) matrix[i][0] = i;
  for (let j = 0; j < cols; j += 1) matrix[0][j] = j;

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[a.length][b.length];
}

function fuzzyTokenMatch(queryToken, targetToken) {
  if (!queryToken || !targetToken) return false;
  if (targetToken.includes(queryToken) || queryToken.includes(targetToken)) return true;
  const tolerance = queryToken.length <= 4 ? 1 : 2;
  return levenshteinDistance(queryToken, targetToken) <= tolerance;
}

function searchMatches(query, searchIndex) {
  if (!query) return true;
  const normalizedQuery = normalizeSearchValue(query);
  const normalizedTarget = normalizeSearchValue(searchIndex);
  if (!normalizedQuery) return true;
  if (normalizedTarget.includes(normalizedQuery)) return true;

  const queryTokens = normalizedQuery.split(" ");
  const targetTokens = normalizedTarget.split(" ");

  return queryTokens.every((queryToken) =>
    targetTokens.some((targetToken) => fuzzyTokenMatch(queryToken, targetToken))
  );
}

function getLocalizedRegionName(region, language) {
  const displayName = phoneRegionDisplayNames[language]?.[region] || phoneRegionDisplayNames.fr?.[region];
  if (displayName) {
    return displayName;
  }
  const fallback = phoneRegionFallbackNames[language]?.[region] || phoneRegionFallbackNames.fr[region];
  try {
    const formatter = new Intl.DisplayNames([language], { type: "region" });
    return formatter.of(region) || fallback || region;
  } catch {
    return fallback || region;
  }
}

function populatePhoneCodeSelect(select, language = currentLanguage || "fr") {
  if (!select) return;

  const previousValue = select.value || "+33";
  const previousSearchPlaceholder = phoneSearchPlaceholders[language] || phoneSearchPlaceholders.fr;
  select.dataset.searchPlaceholder = previousSearchPlaceholder;

  select.innerHTML = "";
  const collator = new Intl.Collator(language, { sensitivity: "base" });
  const localizedEntries = phoneCountryEntries
    .map(({ region, dial, aliases }) => ({
      region,
      dial,
      aliases,
      regionName: getLocalizedRegionName(region, language)
    }))
    .sort((a, b) => collator.compare(a.regionName, b.regionName));

  localizedEntries.forEach(({ region, dial, regionName, aliases }) => {
    const option = document.createElement("option");
    option.value = `${region}|${dial}`;
    option.dataset.dial = dial;
    option.textContent = `${regionName} (${dial})`;
    option.dataset.searchIndex = `${regionName} ${dial} ${region} ${aliases || ""}`;
    select.appendChild(option);
  });

  const matchingOption = Array.from(select.options).find(
    (option) => option.value === previousValue || option.dataset.dial === previousValue
  );
  const fallbackOption = Array.from(select.options).find((option) => option.dataset.dial === "+33");
  select.value = matchingOption?.value || fallbackOption?.value || select.options[0]?.value || "";
}

function getPreferredBrowserLanguage() {
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  let hasNonFrenchPreference = false;

  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }

    const shortCode = candidate.toLowerCase().split("-")[0];

    if (shortCode === "fr") {
      return "fr";
    }

    if (supportedLanguages.includes(shortCode)) {
      return shortCode;
    }

    hasNonFrenchPreference = true;
  }

  return hasNonFrenchPreference ? "en" : null;
}

function renderBalancedAboutCopy(element, language) {
  const text = element.dataset[language];

  if (!text) {
    return;
  }

  if (language !== "fr") {
    element.textContent = text;
    return;
  }

  const breakText = " Sans plastique synthétique polluant";
  const nowrapText = "plus consciente.";
  const breakIndex = text.indexOf(breakText);
  const nowrapIndex = text.lastIndexOf(nowrapText);

  if (breakIndex === -1 || nowrapIndex === -1) {
    element.textContent = text;
    return;
  }

  const beforeBreak = text.slice(0, breakIndex);
  const afterBreakBeforeNowrap = text.slice(breakIndex + 1, nowrapIndex);
  const nowrap = text.slice(nowrapIndex);
  const lineBreak = document.createElement("br");
  const nowrapSpan = document.createElement("span");

  lineBreak.className = "about-copy-break";
  nowrapSpan.className = "about-nowrap";
  nowrapSpan.textContent = nowrap;

  element.replaceChildren(
    document.createTextNode(beforeBreak),
    lineBreak,
    document.createTextNode(` ${afterBreakBeforeNowrap}`),
    nowrapSpan
  );
}

function setLanguage(language) {
  if (!supportedLanguages.includes(language)) language = "fr";
  if (document.documentElement.dataset.localized && language !== document.documentElement.lang) {
    const option = document.querySelector(`[data-language-select] option[value="${language}"]`);
    const target = new URL(option.dataset.url, location.origin);
    target.hash = location.hash;
    languageStorage.set("levchin-language", language);
    location.assign(target.href);
    return;
  }
  currentLanguage = language;
  document.documentElement.lang = language;
  languageStorage.set("levchin-language", language);

  document
    .querySelectorAll("[data-fr][data-en][data-es][data-it][data-ja][data-zh][data-de][data-ko][data-pt]")
    .forEach((element) => {
    if (element.hasAttribute("data-balanced-about")) {
      renderBalancedAboutCopy(element, language);
      return;
    }

    const buttonText = element.querySelector(":scope > .button-text");
    if (buttonText) {
      buttonText.textContent = element.dataset[language];
      return;
    }

    element.textContent = element.dataset[language];
  });



  document
    .querySelectorAll(
      "[data-fr-placeholder][data-en-placeholder][data-es-placeholder][data-it-placeholder][data-ja-placeholder][data-zh-placeholder][data-de-placeholder][data-ko-placeholder][data-pt-placeholder]"
    )
    .forEach((element) => {
    element.placeholder = element.dataset[`${language}Placeholder`];
  });

  if (languageSelect) {
    languageSelect.value = language;
  }

  if (languageCustomButton && languageSelect) {
    const selectedOption = languageSelect.querySelector(`option[value="${language}"]`);
    languageCustomButton.firstElementChild.textContent = selectedOption?.textContent || language;

    languageCustomOptions.forEach((option) => {
      const isActive = option.dataset.languageValue === language;
      option.classList.toggle("is-active", isActive);
      option.setAttribute("aria-selected", String(isActive));
    });
  }

  if (languageCustomLabel?.dataset[language]) {
    languageCustomLabel.textContent = languageCustomLabel.dataset[language];
  }

  document.dispatchEvent(
    new CustomEvent("levchin:languagechange", {
      detail: { language }
    })
  );
}

function dismissLanguageSuggestion() {
  languageStorage.set("levchin-language-suggestion-dismissed", "true");
  document.querySelector("[data-language-suggestion]")?.remove();
}

function maybeOfferLanguageSuggestion() {
  const preferredLanguage = getPreferredBrowserLanguage();

  if (currentLanguage !== "fr" || savedLanguage || dismissedLanguageSuggestion === "true" || !preferredLanguage || preferredLanguage === "fr") {
    return;
  }

  const suggestion = document.createElement("div");
  const targetLabel = languageDisplayNames[preferredLanguage] || preferredLanguage.toUpperCase();

  suggestion.className = "language-suggestion";
  suggestion.dataset.languageSuggestion = "";
  suggestion.innerHTML = `
    <p class="language-suggestion-copy">Ce site est disponible en <strong>${targetLabel}</strong>. Souhaitez-vous changer de langue ?</p>
    <div class="language-suggestion-actions">
      <button type="button" class="language-suggestion-confirm">Passer en ${targetLabel}</button>
      <button type="button" class="language-suggestion-dismiss">Rester en français</button>
    </div>
  `;

  suggestion.querySelector(".language-suggestion-confirm")?.addEventListener("click", () => {
    setLanguage(preferredLanguage);
    dismissLanguageSuggestion();
  });

  suggestion.querySelector(".language-suggestion-dismiss")?.addEventListener("click", () => {
    dismissLanguageSuggestion();
  });

  document.body.appendChild(suggestion);
}

function syncEnhancedSelect(enhancedSelect) {
  const { select, button, options, searchInput } = enhancedSelect;
  const selectedOption = select.options[select.selectedIndex];

  if (button?.firstElementChild) {
    button.firstElementChild.textContent = selectedOption?.textContent || "";
  }

  options.forEach((optionButton, index) => {
    const nativeOption = select.options[index];
    optionButton.textContent = nativeOption?.textContent || "";
    optionButton.dataset.searchIndex = nativeOption?.dataset.searchIndex || nativeOption?.textContent || "";
    optionButton.disabled = Boolean(nativeOption?.disabled);
    optionButton.classList.toggle("is-active", nativeOption?.value === select.value);
    optionButton.setAttribute("aria-selected", String(nativeOption?.value === select.value));
  });

  if (searchInput) {
    searchInput.placeholder = select.dataset.searchPlaceholder || phoneSearchPlaceholders.fr;
    searchInput.value = "";
    options.forEach((optionButton) => {
      optionButton.parentElement?.removeAttribute("hidden");
    });
  }
}

function closeEnhancedSelect(enhancedSelect) {
  enhancedSelect.wrapper.classList.remove("is-open");
  enhancedSelect.button.setAttribute("aria-expanded", "false");
}

// One keyboard contract for both language and contact dropdowns.
function enableDropdownKeyboard(wrapper, button, list, options, searchInput = null) {
  const close = (restoreFocus = false) => {
    wrapper.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus();
  };
  options.forEach(option => { option.tabIndex = -1; });
  wrapper.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    if (event.target === searchInput && ["Home", "End"].includes(event.key)) return;
    event.preventDefault();
    wrapper.classList.add("is-open");
    button.setAttribute("aria-expanded", "true");
    const visible = options.filter(option => !option.disabled && !option.parentElement.hidden);
    const current = visible.indexOf(document.activeElement);
    let next = event.key === "ArrowUp" ? current - 1 : current + 1;
    if (current < 0) next = event.key === "ArrowUp" ? visible.length - 1 : 0;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = visible.length - 1;
    visible[Math.max(0, Math.min(visible.length - 1, next))]?.focus();
  });
  wrapper.addEventListener("focusout", () => {
    setTimeout(() => {
      if (!wrapper.contains(document.activeElement)) close();
    }, 0);
  });
  list.addEventListener("click", event => {
    if (event.target.closest?.('[role="option"]')) close(true);
  });
}

function enhanceSelect(select) {
  const host = select.closest(".select-wrap");

  if (!host || host.dataset.selectEnhanced === "true") {
    return null;
  }

  const wrapper = document.createElement("div");
  const button = document.createElement("button");
  const list = document.createElement("ul");
  const optionButtons = [];
  const enableSearch = select.hasAttribute("data-select-search");
  let searchInput = null;

  host.classList.add("is-enhanced");
  host.dataset.selectEnhanced = "true";
  wrapper.className = "form-select-custom";
  if (enableSearch) {
    wrapper.classList.add("form-select-custom-searchable");
  }
  button.className = "form-select-button";
  button.type = "button";
  button.setAttribute("aria-haspopup", "listbox");
  button.setAttribute("aria-expanded", "false");
  button.id = `${select.id}-trigger`;
  list.id = `${select.id}-options`;
  button.setAttribute("aria-controls", list.id);
  const label = document.querySelector(`label[for="${select.id}"]`);
  if (label) {
    label.id ||= `${select.id}-label`;
    button.setAttribute("aria-labelledby", `${label.id} ${button.id}`);
    label.addEventListener("click", () => button.focus());
    list.setAttribute("aria-labelledby", label.id);
  } else if (select.hasAttribute("aria-label")) {
    button.setAttribute("aria-label", select.getAttribute("aria-label"));
    list.setAttribute("aria-label", select.getAttribute("aria-label"));
  }
  list.className = "form-select-list";
  list.setAttribute("role", "listbox");
  button.innerHTML = `<span></span><i aria-hidden="true"></i>`;

  if (enableSearch) {
    const searchWrap = document.createElement("li");
    searchWrap.className = "form-select-search-item";
    searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.className = "form-select-search";
    searchInput.autocomplete = "off";
    searchInput.spellcheck = false;
    searchInput.placeholder = select.dataset.searchPlaceholder || "Rechercher un pays ou indicatif";
    searchInput.setAttribute("aria-label", searchInput.placeholder);
    searchWrap.appendChild(searchInput);
    list.appendChild(searchWrap);
  }

  Array.from(select.options).forEach((option) => {
    const item = document.createElement("li");
    item.setAttribute("role", "presentation");
    const optionButton = document.createElement("button");

    optionButton.type = "button";
    optionButton.className = "form-select-option";
    optionButton.dataset.value = option.value;
    optionButton.setAttribute("role", "option");

    optionButton.addEventListener("click", () => {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      closeEnhancedSelect(enhancedSelect);
    });

    item.appendChild(optionButton);
    list.appendChild(item);
    optionButtons.push(optionButton);
  });

  wrapper.appendChild(button);
  wrapper.appendChild(list);
  host.appendChild(wrapper);

  const enhancedSelect = { select, host, wrapper, button, list, options: optionButtons };
  if (searchInput) {
    enhancedSelect.searchInput = searchInput;
  }

  button.addEventListener("click", () => {
    const isOpen = wrapper.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(isOpen));
    if (isOpen && searchInput) {
      setTimeout(() => searchInput?.focus(), 0);
    }
  });

  document.addEventListener("click", (event) => {
    if (!wrapper.contains(event.target)) {
      closeEnhancedSelect(enhancedSelect);
    }
  });

  select.addEventListener("change", () => {
    syncEnhancedSelect(enhancedSelect);
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value;
      optionButtons.forEach((optionButton) => {
        const matches = searchMatches(query, optionButton.dataset.searchIndex || optionButton.textContent);
        optionButton.parentElement?.toggleAttribute("hidden", !matches);
      });
    });
  }

  syncEnhancedSelect(enhancedSelect);
  enableDropdownKeyboard(wrapper, button, list, optionButtons, searchInput);
  enhancedSelects.push(enhancedSelect);
  return enhancedSelect;
}

if (languageSelect) {
  const nativeLabel = languageSelect.closest(".language-select-label");
  const languageCustom = document.createElement("div");
  const labelText = nativeLabel?.querySelector("span")?.cloneNode(true);
  const customButton = document.createElement("button");
  const customList = document.createElement("ul");

  languageCustom.className = "language-custom";
  customButton.className = "language-custom-button";
  customButton.type = "button";
  customButton.setAttribute("aria-haspopup", "listbox");
  customButton.setAttribute("aria-expanded", "false");
  customList.className = "language-custom-list";
  customList.setAttribute("role", "listbox");
  customList.id = "language-options";
  customButton.id = "language-trigger";
  customButton.setAttribute("aria-controls", customList.id);

  if (labelText) {
    labelText.className = "language-custom-label";
    labelText.id = "language-label";
    customButton.setAttribute("aria-labelledby", "language-label language-trigger");
    customList.setAttribute("aria-labelledby", "language-label");
    languageCustomLabel = labelText;
    languageCustom.appendChild(labelText);
  }

  customButton.innerHTML = `<span>${languageSelect.options[languageSelect.selectedIndex]?.textContent || "Français"}</span><i aria-hidden="true"></i>`;
  languageCustom.appendChild(customButton);

  Array.from(languageSelect.options).forEach((option) => {
    const listItem = document.createElement("li");
    listItem.setAttribute("role", "presentation");
    const optionButton = document.createElement("button");

    optionButton.className = "language-custom-option";
    optionButton.type = "button";
    optionButton.dataset.languageValue = option.value;
    optionButton.textContent = option.textContent;
    optionButton.setAttribute("role", "option");

    optionButton.addEventListener("click", () => {
      setLanguage(option.value);
      languageCustom.classList.remove("is-open");
      customButton.setAttribute("aria-expanded", "false");
    });

    listItem.appendChild(optionButton);
    customList.appendChild(listItem);
    languageCustomOptions.push(optionButton);
  });

  languageCustom.appendChild(customList);
  nativeLabel?.insertAdjacentElement("afterend", languageCustom);
  nativeLabel?.classList.add("is-enhanced");
  languageCustomButton = customButton;
  enableDropdownKeyboard(languageCustom, customButton, customList, languageCustomOptions);

  customButton.addEventListener("click", () => {
    const isOpen = languageCustom.classList.toggle("is-open");
    customButton.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (event) => {
    if (!languageCustom.contains(event.target)) {
      languageCustom.classList.remove("is-open");
      customButton.setAttribute("aria-expanded", "false");
    }
  });

  languageSelect.addEventListener("change", (event) => {
    setLanguage(event.target.value);
  });

  setLanguage(currentLanguage);
  maybeOfferLanguageSuggestion();
}

const phoneCodeSelect = document.querySelector("#contact-phone-code");
if (phoneCodeSelect) {
  populatePhoneCodeSelect(phoneCodeSelect, currentLanguage);
}

document.querySelectorAll("select[data-enhance-select]").forEach((select) => {
  enhanceSelect(select);
});

document.addEventListener("levchin:languagechange", () => {
  if (phoneCodeSelect) {
    populatePhoneCodeSelect(phoneCodeSelect, currentLanguage);
  }
  enhancedSelects.forEach(syncEnhancedSelect);
});

const comingSoonTrigger = document.querySelector("[data-coming-soon]");
const comingSoonToast = document.querySelector("[data-coming-soon-toast]");
let comingSoonTimeout;

if (comingSoonTrigger && comingSoonToast) {
  if (!comingSoonTrigger.parentElement?.classList.contains("coming-soon-anchor")) {
    const anchor = document.createElement("span");
    anchor.className = "coming-soon-anchor";
    comingSoonTrigger.parentNode.insertBefore(anchor, comingSoonTrigger);
    anchor.appendChild(comingSoonTrigger);
    anchor.appendChild(comingSoonToast);
  }

  const hideComingSoonToast = () => {
    comingSoonToast.classList.remove("is-visible");
  };

  comingSoonTrigger.addEventListener("click", (event) => {
    event.preventDefault();
    comingSoonToast.classList.add("is-visible");

    window.clearTimeout(comingSoonTimeout);
    comingSoonTimeout = window.setTimeout(() => {
      hideComingSoonToast();
    }, 2600);
  });

  comingSoonToast.addEventListener("click", () => {
    hideComingSoonToast();
  });

  comingSoonToast.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " " || event.key === "Escape") {
      event.preventDefault();
      hideComingSoonToast();
    }
  });

  comingSoonToast.tabIndex = 0;
}

const contactForm = document.querySelector("[data-contact-form]");

const newsletterForm = document.querySelector("#newsletter-form");
if (newsletterForm) {
  const dialog = document.querySelector("#letter-dialog");
  const details = newsletterForm.querySelector(".newsletter-details");
  const smallScreen = matchMedia("(max-width: 600px)");
  function adaptDetails() { details.open = !smallScreen.matches; }
  adaptDetails();
  smallScreen.addEventListener("change", adaptDetails);
  const receipt = dialog.querySelector("#letter-receipt");
  function showReceipt(confirmed) {
    receipt.hidden = !confirmed;
    dialog.classList.toggle("has-receipt", confirmed);
    newsletterForm.inert = confirmed;
    dialog.setAttribute("aria-labelledby", confirmed ? "receipt-title" : "letter-title");
    if (confirmed && dialog.open) {
      dialog.scrollTop = 0;
      receipt.querySelector("h2").focus();
    }
  }
  document.querySelector("#letter-open").addEventListener("click", () => { showReceipt(false); dialog.showModal(); document.querySelector("#letter-title").focus(); });
  document.querySelector("#letter-close").addEventListener("click", () => dialog.close());
  // Older browsers need a fallback for native dialog light dismissal.
  if (dialog.closedBy !== "any") {
    const outside = ({ clientX, clientY }) => {
      const box = dialog.getBoundingClientRect();
      return clientX < box.left || clientX >= box.right || clientY < box.top || clientY >= box.bottom;
    };
    let touchStart = null;
    document.addEventListener("touchstart", event => {
      const touch = event.touches[0];
      touchStart = dialog.open && event.touches.length === 1 && outside(touch) ? touch : null;
    }, { capture: true, passive: true });
    document.addEventListener("touchcancel", () => { touchStart = null; }, true);
    document.addEventListener("touchend", event => {
      const start = touchStart;
      touchStart = null;
      const end = event.changedTouches[0];
      if (!dialog.open || !start || end.identifier !== start.identifier || !outside(end)) return;
      if (Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY) > 12) return;
      event.preventDefault();
      dialog.close();
    }, { capture: true, passive: false });
    let pressedOutside = false;
    document.addEventListener("pointerdown", event => {
      pressedOutside = dialog.open && event.isPrimary && event.button === 0 && outside(event);
    }, true);
    document.addEventListener("click", event => {
      if (dialog.open && pressedOutside && outside(event)) dialog.close();
      pressedOutside = false;
    }, true);
  }
  dialog.addEventListener("close", () => document.querySelector("#letter-open").focus());
  if (location.hash === "#inscription-confirmee") {
    history.replaceState(history.state, "", location.pathname + location.search + "#newsletter");
    dialog.showModal();
    showReceipt(true);
  }
  const email = newsletterForm.querySelector('[name="EMAIL"]');
  const button = newsletterForm.querySelector('button[type="submit"]');
  const consent = document.querySelector("#newsletter-consent");
  const trap = newsletterForm.querySelector('[name="email_address_check"]');
  const status = document.querySelector("#newsletter-status");
  let endpoint = null;
  let state = "unavailable";
  let pending = false;
  const messages = {
    pending: {
      fr: "Envoi en cours…", en: "Sending…", es: "Enviando…", it: "Invio in corso…",
      de: "Wird gesendet…", pt: "A enviar…", ja: "送信中…", ko: "전송 중…", zh: "正在发送…"
    },
    error: {
      fr: "L’envoi n’a pas pu être confirmé. Vérifiez votre adresse et votre connexion, puis réessayez.",
      en: "Submission could not be confirmed. Check your email address and connection, then try again.",
      es: "No se pudo confirmar el envío. Compruebe su dirección y conexión e inténtelo de nuevo.",
      it: "Non è stato possibile confermare l’invio. Verifichi l’indirizzo email e la connessione, quindi riprovi.",
      de: "Der Versand konnte nicht bestätigt werden. Prüfen Sie Adresse und Verbindung und versuchen Sie es erneut.",
      pt: "Não foi possível confirmar o envio. Verifique o endereço e a ligação e tente novamente.",
      ja: "送信を確認できませんでした。メールアドレスと接続を確認して再度お試しください。",
      ko: "전송을 확인할 수 없습니다. 이메일 주소와 연결을 확인한 후 다시 시도해 주세요.",
      zh: "无法确认提交。请检查邮箱地址和网络连接，然后重试。"
    }
  };
  const renderStatus = () => {
    status.hidden = state === "idle";
    status.classList.toggle("newsletter-status-success", state === "success");
    if (state === "success") {
      const [title, detail] = messages.success[currentLanguage] || messages.success.fr;
      const icon = document.createElement("span");
      icon.className = "newsletter-status-icon";
      icon.setAttribute("aria-hidden", "true");
      const copy = document.createElement("span");
      const heading = document.createElement("strong");
      heading.textContent = title;
      const explanation = document.createElement("span");
      explanation.textContent = detail;
      copy.append(heading, explanation);
      status.replaceChildren(icon, copy);
    } else {
      status.textContent = state === "unavailable" ? status.dataset[currentLanguage] : messages[state]?.[currentLanguage] || "";
    }
  };
  try {
    const url = new URL(window.LEVCHIN_CONFIG?.newsletterUrl);
    if (url.protocol === "https:" && url.hostname.endsWith(".sibforms.com") && url.pathname.startsWith("/serve/") && !url.username && !url.password) {
      url.searchParams.set("isAjax", "1");
      endpoint = url.href;
      email.disabled = false;
      button.disabled = false;
      state = "idle";
    }
  } catch { /* No submission without a valid public Brevo endpoint. */ }
  renderStatus();
  document.addEventListener("levchin:languagechange", renderStatus);
  email.addEventListener("input", () => {
    email.removeAttribute("aria-invalid");
    if (!pending && endpoint) { state = "idle"; renderStatus(); }
  });
  newsletterForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!endpoint || pending || !newsletterForm.reportValidity()) return;
    // Keep Brevo’s native honeypot and reject filled traps before making a request.
    if (trap.value) return;
    pending = true;
    state = "pending";
    newsletterForm.setAttribute("aria-busy", "true");
    newsletterForm.elements.locale.value = ["fr", "en", "es", "it", "pt", "de"].includes(currentLanguage) ? currentLanguage : "fr";
    newsletterForm.elements.LANGUE_NEWSLETTER.value = currentLanguage;
    const body = new FormData(newsletterForm);
    body.set("g-recaptcha-response", window.LEVCHIN_CAPTCHA.token());
    consent.disabled = true;
    email.readOnly = true;
    button.disabled = true;
    renderStatus();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      // Same public multipart POST used by Brevo's HTML embed; no secret or redirect.
      const response = await fetch(endpoint, { method: "POST", body, credentials: "omit", signal: controller.signal });
      const result = await response.json();
      if (!response.ok || ![true, 1].includes(result.success)) {
        if (result.errors?.EMAIL) email.setAttribute("aria-invalid", "true");
        throw new Error("Subscription not accepted");
      }
      state = "idle";
      showReceipt(true);
      newsletterForm.reset();
    } catch {
      state = "error";
    } finally {
      window.LEVCHIN_CAPTCHA?.reset();
      clearTimeout(timeout);
      pending = false;
      consent.disabled = false;
      email.readOnly = false;
      button.disabled = false;
      newsletterForm.removeAttribute("aria-busy");
      renderStatus();
    }
  });
}

if (contactForm) {
  const contactError = document.querySelector("[data-contact-error]");
  const messageField = contactForm.querySelector("#contact-message");
  const messageCount = contactForm.querySelector("[data-message-count]");
  const formFields = Array.from(contactForm.querySelectorAll("[data-field-name]"));
  const subject = contactForm.querySelector("#contact-subject");
  const subjectDetail = contactForm.querySelector("#contact-subject-detail");
  contactForm.noValidate = true;
  subject.disabled = false;
  subject.closest("[data-subject-picker]").hidden = false;
  const fieldErrors = new Map();
  const contactMessages = {
    required: {
      fr: "Veuillez renseigner ce champ obligatoire.",
      en: "Please complete this required field.",
      es: "Complete este campo obligatorio.",
      it: "Compili questo campo obbligatorio.",
      ja: "この必須項目を入力してください。",
      zh: "请填写此必填字段。",
      de: "Bitte füllen Sie dieses Pflichtfeld aus.",
      ko: "이 필수 항목을 입력해 주세요.",
      pt: "Preencha este campo obrigatório."
    },
    subject: {
      fr: "Veuillez sélectionner un sujet.",
      en: "Please select a subject.",
      es: "Seleccione un asunto.",
      it: "Selezioni un argomento.",
      ja: "件名を選択してください。",
      zh: "请选择主题。",
      de: "Bitte wählen Sie ein Thema aus.",
      ko: "주제를 선택해 주세요.",
      pt: "Selecione um assunto."
    },
    email: {
      fr: "Veuillez entrer une adresse email valide.",
      en: "Please enter a valid email address.",
      es: "Introduzca una dirección de correo electrónico válida.",
      it: "Inserisca un indirizzo email valido.",
      ja: "有効なメールアドレスを入力してください。",
      zh: "请输入有效的电子邮箱地址。",
      de: "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
      ko: "유효한 이메일 주소를 입력해 주세요.",
      pt: "Introduza um endereço de email válido."
    },
    phone: {
      fr: "Veuillez entrer un numéro de téléphone valide.",
      en: "Please enter a valid phone number.",
      es: "Introduzca un número de teléfono válido.",
      it: "Inserisca un numero di telefono valido.",
      ja: "有効な電話番号を入力してください。",
      zh: "请输入有效的电话号码。",
      de: "Bitte geben Sie eine gültige Telefonnummer ein.",
      ko: "유효한 전화번호를 입력해 주세요.",
      pt: "Introduza um número de telefone válido."
    },
    messageLength: {
      fr: "Votre message ne peut pas dépasser 500 caractères.",
      en: "Your message cannot exceed 500 characters.",
      es: "Su mensaje no puede superar los 500 caracteres.",
      it: "Il suo messaggio non può superare i 500 caratteri.",
      ja: "メッセージは500文字以内で入力してください。",
      zh: "您的留言不能超过 500 个字符。",
      de: "Ihre Nachricht darf 500 Zeichen nicht überschreiten.",
      ko: "메시지는 500자를 초과할 수 없습니다.",
      pt: "A sua mensagem não pode ultrapassar 500 caracteres."
    },
    form: {
      fr: "Certains champs obligatoires sont manquants ou incomplets. Vérifiez les champs en rouge avant d’envoyer votre message.",
      en: "Some required fields are missing or incomplete. Check the fields in red before sending your message.",
      es: "Algunos campos obligatorios faltan o están incompletos. Revise los campos en rojo antes de enviar su mensaje.",
      it: "Alcuni campi obbligatori non sono compilati o sono incompleti. Controlli i campi evidenziati in rosso prima di inviare il messaggio.",
      ja: "必須項目の一部が未入力、または不完全です。送信前に赤く表示された項目をご確認ください。",
      zh: "部分必填字段缺失或不完整。请先检查红色标出的字段，再发送您的留言。",
      de: "Einige Pflichtfelder fehlen oder sind unvollständig. Prüfen Sie die rot markierten Felder, bevor Sie Ihre Nachricht senden.",
      ko: "일부 필수 항목이 비어 있거나 올바르지 않습니다. 메시지를 보내기 전에 빨간색으로 표시된 항목을 확인해 주세요.",
      pt: "Alguns campos obrigatórios estão em falta ou incompletos. Verifique os campos a vermelho antes de enviar a sua mensagem."
    }
  };
  const getContactLanguage = () => currentLanguage || document.documentElement.lang || "fr";
  const getContactMessage = (key) => contactMessages[key]?.[getContactLanguage()] || contactMessages[key]?.fr || "";

  const updateMessageCount = () => {
    if (!messageField || !messageCount) {
      return;
    }

    messageCount.textContent = `${messageField.value.length} / ${messageField.maxLength}`;
  };

  const setFieldError = (field, message) => {
    const fieldName = field.dataset.fieldName;
    const wrapper = field.closest(".field-group");
    const errorNode = contactForm.querySelector(`[data-field-error="${fieldName}"]`);

    if (errorNode) {
      errorNode.textContent = message || "";
    }

    wrapper?.classList.toggle("is-invalid", Boolean(message));
    field.setAttribute("aria-invalid", String(Boolean(message)));
    if (errorNode) {
      errorNode.id ||= `${field.id}-error`;
      const descriptions = new Set((field.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
      descriptions.add(errorNode.id);
      field.setAttribute("aria-describedby", [...descriptions].join(" "));
    }
    const enhanced = enhancedSelects.find(item => item.select === field);
    if (enhanced) {
      enhanced.button.setAttribute("aria-invalid", String(Boolean(message)));
      if (errorNode) enhanced.button.setAttribute("aria-describedby", errorNode.id);
    }

    if (message) {
      fieldErrors.set(fieldName, message);
    } else {
      fieldErrors.delete(fieldName);
    }
  };

  function syncSubjectDetail() {
    const other = subject.value === "other";
    subjectDetail.closest("[data-subject-detail]").hidden = !other;
    subjectDetail.disabled = !other;
    subjectDetail.required = other;
    if (!other) {
      subjectDetail.value = "";
      setFieldError(subjectDetail, "");
    }
  }
  subject.addEventListener("change", syncSubjectDetail);
  syncSubjectDetail();

  const validateField = (field) => {
    const value = field.value.trim();
    const validationType = field.dataset.validate;

    if (!value && !field.hasAttribute("data-required-field")) { setFieldError(field, ""); return true; }
    if (!value) {
      setFieldError(field, field.dataset.fieldName === "subject" ? getContactMessage("subject") : getContactMessage("required"));
      return false;
    }

    if (field.dataset.fieldName === "message" && value.length > field.maxLength) {
      setFieldError(field, getContactMessage("messageLength"));
      return false;
    }

    if (validationType === "email") {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(value)) {
        setFieldError(field, getContactMessage("email"));
        return false;
      }
    }

    if (validationType === "phone") {
      const digits = value.replace(/[^\d]/g, "");
      if (digits.length < 6) {
        setFieldError(field, getContactMessage("phone"));
        return false;
      }
    }

    setFieldError(field, "");
    return true;
  };

  const validateContactForm = () => {
    const invalidFields = formFields.filter((field) => !field.disabled && !validateField(field));

    if (invalidFields.length > 0) {
      contactError?.classList.add("is-visible");
      contactError.textContent = getContactMessage("form");
      const firstInvalid = invalidFields[0];
      const focusTarget = enhancedSelects.find(item => item.select === firstInvalid)?.button || firstInvalid;
      focusTarget?.focus({ preventScroll: true });
      focusTarget?.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "center" });
      return false;
    }

    contactError?.classList.remove("is-visible");
    return true;
  };

  formFields.forEach((field) => {
    const eventName = field.tagName === "SELECT" ? "change" : "input";
    field.addEventListener(eventName, () => {
      validateField(field);
      contactError?.classList.remove("is-visible");
      if (field === messageField) {
        updateMessageCount();
      }
    });

    field.addEventListener("blur", () => {
      validateField(field);
    });
  });

  const deliveryStatus = contactForm.querySelector("[data-contact-result]");
  const sendButton = contactForm.querySelector("[data-contact-submit]");
  const deliveryCopy = {
    fr: ["Votre message a été transmis à la maison.", "Votre envoi n’a pas pu être confirmé. Réessayez dans un instant."],
    en: ["Your message has been submitted.", "We could not confirm submission. Please try again."],
    es: ["Su mensaje ha sido enviado.", "No se pudo confirmar el envío. Inténtelo de nuevo."],
    it: ["Il suo messaggio è stato inviato.", "Invio non confermato. Riprovi tra poco."],
    pt: ["A sua mensagem foi enviada.", "Não foi possível confirmar o envio. Tente novamente."],
    de: ["Ihre Nachricht wurde übermittelt.", "Der Versand konnte nicht bestätigt werden. Bitte versuchen Sie es erneut."],
    ja: ["メッセージを送信しました。", "送信を確認できませんでした。もう一度お試しください。"],
    ko: ["메시지가 전송되었습니다.", "전송을 확인할 수 없습니다. 다시 시도해 주세요."],
    zh: ["您的留言已提交。", "未能确认发送，请稍后再试。"]
  };
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!validateContactForm()) {
      return;
    }

    const formData = new FormData(contactForm);
    formData.set("CONTACT_SUBJECT", subject.value === "other" ? subjectDetail.value.trim() : subject.selectedOptions[0].textContent.trim());
    if (sendButton.disabled) return;
    sendButton.disabled = true;
    const copy = deliveryCopy[getContactLanguage()] || deliveryCopy.fr;
    deliveryStatus.hidden = true;
    try {
      const url = new URL(contactForm.action);
      if (url.protocol !== "https:" || !url.hostname.endsWith(".sibforms.com") || !url.pathname.startsWith("/serve/")) throw new Error("Invalid form endpoint");
      url.searchParams.set("isAjax", "1");
      const response = await fetch(url, {method: "POST", body: formData, credentials: "omit", signal: AbortSignal.timeout(15000)});
      if (!response.ok || ![true, 1].includes((await response.json()).success)) throw new Error("Submission rejected");
      deliveryStatus.classList.add("contact-success");
      deliveryStatus.textContent = copy[0];
      contactForm.reset();
      syncSubjectDetail();
      enhancedSelects.forEach(syncEnhancedSelect);
      updateMessageCount();
    } catch {
      deliveryStatus.classList.remove("contact-success");
      deliveryStatus.textContent = copy[1];
    } finally {
      sendButton.disabled = false;
      deliveryStatus.hidden = false;
    }
  });

  document.addEventListener("levchin:languagechange", () => {
    if (contactError?.classList.contains("is-visible")) {
      contactError.textContent = getContactMessage("form");
    }

    formFields.forEach((field) => {
      if (fieldErrors.has(field.dataset.fieldName)) {
        validateField(field);
      }
    });

    updateMessageCount();
  });

  updateMessageCount();
}

(() => {
  const toggle = document.querySelector(".mobile-menu-toggle");
  if (!toggle) return;
  const nav = document.getElementById(toggle.getAttribute("aria-controls"));
  const close = () => toggle.setAttribute("aria-expanded", "false");
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
  });
  toggle.addEventListener("keydown", event => {
    if (event.key === "Tab" && !event.shiftKey && toggle.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      nav.querySelector("a")?.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!toggle.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      close();
      toggle.focus();
    }
  });
  document.addEventListener("focusin", event => {
    if (event.target !== toggle && !nav.contains(event.target)) close();
  });
  const header = toggle.closest(".site-header");
  const brand = header.querySelector(".brand");
  const compactWidth = window.matchMedia("(max-width: 60em)");
  function fitMenu() {
    const focused = document.activeElement;
    const wasCompact = header.hasAttribute("data-compact-nav");
    // Measure the full row using its desktop styles, including translated labels.
    let compact = compactWidth.matches;
    if (!compact) {
      header.removeAttribute("data-compact-nav");
      const style = getComputedStyle(header);
      const available = header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const gap = parseFloat(getComputedStyle(nav).columnGap) || 0;
      const links = Array.from(nav.children);
      const linksWidth = links.reduce((sum, link) => sum + link.getBoundingClientRect().width, 0);
      compact = brand.offsetWidth + Math.max(nav.offsetWidth, linksWidth + gap * (links.length - 1)) + 16 > available;
    }
    header.toggleAttribute("data-compact-nav", compact);
    if (compact !== wasCompact) {
      close();
      if (compact && nav.contains(focused)) toggle.focus();
      if (!compact && focused === toggle) nav.querySelector("a")?.focus();
    }
    const clearance = compact && toggle.getAttribute("aria-expanded") === "true"
      ? Math.ceil(nav.getBoundingClientRect().bottom - header.getBoundingClientRect().top + 16) : 0;
    header.parentElement.style.setProperty("--menu-clearance", clearance + "px");
  }
  fitMenu();
  const observer = new ResizeObserver(fitMenu);
  for (const element of [header, brand, ...nav.children]) observer.observe(element);
  new MutationObserver(fitMenu).observe(toggle, {attributes: true, attributeFilter: ["aria-expanded"]});
  document.addEventListener("levchin:languagechange", fitMenu);
  compactWidth.addEventListener("change", fitMenu);
  document.fonts?.ready.then(fitMenu);
})();
