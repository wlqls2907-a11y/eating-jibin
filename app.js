(function () {
  "use strict";

  const STORAGE_EXCLUDED = "mealExcluded";
  const STORAGE_EATEN = "mealEaten";

  const MEAL_TYPES = ["아침", "점심", "저녁"];

  const FOODS = {
    아침: [
      "토스트", "계란말이", "죽", "샐러드", "요거트", "바나나", "오트밀", "김밥",
      "된장찌개", "계란밥", "두부조림", "미역국", "수프", "팬케이크", "베이글"
    ],
    점심: [
      "비빔밥", "김치찌개", "된장찌개", "불고기", "제육볶음", "돈까스", "칼국수",
      "냉면", "삼겹살", "짜장면", "짬뽕", "덮밥", "국밥", "쌈밥", "파스타",
      "돈가스", "우동", "비빔냉면", "김치볶음밥", "순두부찌개"
    ],
    저녁: [
      "삼겹살", "불고기", "찌개류", "구이", "탕", "전", "비빔밥", "덮밥",
      "파스타", "스테이크", "샐러드", "수제비", "만두", "전골", "닭갈비",
      "곱창", "족발", "보쌈", "회", "초밥"
    ]
  };

  let currentRecommendations = { 아침: null, 점심: null, 저녁: null };
  window.currentRecommendations = currentRecommendations;

  function getExcluded() {
    try {
      const raw = localStorage.getItem(STORAGE_EXCLUDED);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function setExcluded(arr) {
    localStorage.setItem(STORAGE_EXCLUDED, JSON.stringify(arr));
  }

  function removeFromExcluded(foodName) {
    const arr = getExcluded().filter(function (f) { return f !== foodName; });
    setExcluded(arr);
  }

  function getEaten() {
    try {
      const raw = localStorage.getItem(STORAGE_EATEN);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function addEaten(entry) {
    const list = getEaten();
    list.push(entry);
    localStorage.setItem(STORAGE_EATEN, JSON.stringify(list));
  }

  function todayString() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function pickOne(mealType) {
    const pool = FOODS[mealType] || [];
    const excluded = getExcluded();
    const candidates = pool.filter(function (f) { return excluded.indexOf(f) === -1; });
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function updateRecommendation(mealType) {
    const food = pickOne(mealType);
    currentRecommendations[mealType] = food;
    const el = document.getElementById("food-" + (mealType === "아침" ? "morning" : mealType === "점심" ? "lunch" : "dinner"));
    if (el) el.textContent = food || "(추천할 음식 없음)";
    updateEatenBadge(mealType);
  }

  function updateAllRecommendations() {
    MEAL_TYPES.forEach(updateRecommendation);
  }

  function updateEatenBadge(mealType) {
    const today = todayString();
    const eaten = getEaten();
    const hasEaten = eaten.some(function (e) { return e.date === today && e.mealType === mealType; });
    const id = "eaten-badge-" + (mealType === "아침" ? "morning" : mealType === "점심" ? "lunch" : "dinner");
    const badge = document.getElementById(id);
    if (badge) {
      if (hasEaten) badge.classList.remove("hidden");
      else badge.classList.add("hidden");
    }
  }

  function renderRecordView() {
    const list = document.getElementById("record-list");
    const emptyEl = document.getElementById("record-empty");
    if (!list || !emptyEl) return;

    const eaten = getEaten();
    const sorted = eaten.slice().sort(function (a, b) {
      return (b.date + b.mealType).localeCompare(a.date + a.mealType);
    });

    list.innerHTML = "";
    if (sorted.length === 0) {
      emptyEl.classList.remove("hidden");
      return;
    }
    emptyEl.classList.add("hidden");
    sorted.forEach(function (e) {
      const li = document.createElement("div");
      li.className = "record-item";
      li.innerHTML = "<span class=\"date\">" + escapeHtml(e.date) + "</span> <span class=\"meal-type\">" + escapeHtml(e.mealType) + "</span> <span class=\"food\">" + escapeHtml(e.food) + "</span>";
      list.appendChild(li);
    });
  }

  function renderExcludedView() {
    const list = document.getElementById("excluded-list");
    const emptyEl = document.getElementById("excluded-empty");
    if (!list || !emptyEl) return;

    const excluded = getExcluded();
    list.innerHTML = "";
    if (excluded.length === 0) {
      emptyEl.classList.remove("hidden");
      return;
    }
    emptyEl.classList.add("hidden");
    excluded.forEach(function (food) {
      const row = document.createElement("div");
      row.className = "excluded-item";
      row.innerHTML = "<span class=\"excluded-food\">" + escapeHtml(food) + "</span><button type=\"button\" class=\"btn btn-restore\">제외 해제</button>";
      list.appendChild(row);
      row.querySelector(".btn-restore").addEventListener("click", function () {
        removeFromExcluded(food);
        renderExcludedView();
      });
    });
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function onReroll(mealType) {
    updateRecommendation(mealType);
  }

  function onExclude(mealType) {
    const food = currentRecommendations[mealType];
    if (!food) return;
    const arr = getExcluded();
    if (arr.indexOf(food) === -1) {
      arr.push(food);
      setExcluded(arr);
    }
    updateRecommendation(mealType);
  }

  function onEaten(mealType) {
    const food = currentRecommendations[mealType];
    if (!food) return;
    addEaten({ date: todayString(), mealType: mealType, food: food });
    updateEatenBadge(mealType);
  }

  function switchView(viewId) {
    document.querySelectorAll(".view").forEach(function (v) { v.classList.remove("active"); });
    document.querySelectorAll(".taskbar .tab").forEach(function (t) { t.classList.remove("active"); });
    const view = document.getElementById(viewId + "-view");
    const tab = document.querySelector(".taskbar .tab[data-view=\"" + viewId + "\"]");
    if (view) view.classList.add("active");
    if (tab) tab.classList.add("active");
    if (viewId === "record") renderRecordView();
    if (viewId === "excluded") renderExcludedView();
  }

  function initTabs() {
    document.querySelectorAll(".taskbar .tab").forEach(function (tab) {
      tab.addEventListener("click", function (e) {
        e.preventDefault();
        var view = tab.getAttribute("data-view");
        if (view) switchView(view);
      });
    });
  }

  function initButtons() {
    document.querySelectorAll(".btn-reroll").forEach(function (btn) {
      btn.addEventListener("click", function () { onReroll(btn.getAttribute("data-meal")); });
    });
    document.querySelectorAll(".btn-exclude").forEach(function (btn) {
      btn.addEventListener("click", function () { onExclude(btn.getAttribute("data-meal")); });
    });
    document.querySelectorAll(".btn-eaten").forEach(function (btn) {
      btn.addEventListener("click", function () { onEaten(btn.getAttribute("data-meal")); });
    });
  }

  function init() {
    updateAllRecommendations();
    initTabs();
    initButtons();
    if (typeof window.initMapView === "function") window.initMapView();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
