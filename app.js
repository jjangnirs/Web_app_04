/**
 * 명언 카드 — 클라이언트 단일 스크립트
 *
 * 역할 요약:
 * - 내장 명언 + localStorage에 저장한 사용자 명언을 합쳐 난수로 표시 (연속 동일 문구 회피)
 * - 복사 · Web Share API · 미지원 시 X(트위터) 인텐트 링크
 * - 사용자 명언 추가·삭제 및 목록 렌더링
 *
 * 전역 네임스페이스 오염 방지를 위해 IIFE로 감쌌습니다.
 */
(function () {
  "use strict";

  // ----- 저장소 -----

  /** 사용자 명언 JSON 배열을 넣는 localStorage 키 (버전 접미사로 스키마 변경 시 구분 가능) */
  const STORAGE_KEY = "quoteCardUserQuotes:v1";

  /**
   * 내장 명언 20개 — 코드에 포함된 고정 배열 (네트워크 없이 동작)
   * 각 항목: text(본문), author(출처)
   */
  const BUILTIN_QUOTES = [
    { text: "시작이 반이다.", author: "속담" },
    { text: "행동은 모래시계와 같다.", author: "윌리엄 제임스" },
    { text: "오늘 할 수 있는 일을 내일로 미루지 마라.", author: "벤저민 프랭클린" },
    {
      text: "위대한 일을 하려고 기다리지 말고, 기다리는 자리에서 위대한 일을 하라.",
      author: "나폴레온 힐",
    },
    { text: "실패는 성공의 어머니다.", author: "토마스 에디슨" },
    { text: "가장 큰 영광은 넘어질 때마다 일어서는 데 있다.", author: "넬슨 만델라" },
    { text: "삶이 있는 한 희망은 있다.", author: "키케로" },
    { text: "천 마디 말보다 하나의 행동이 더 가치 있다.", author: "벤저민 디즈레일리" },
    { text: "노력하는 데 후회하지 않으리라고 다짐해야 한다.", author: "허생" },
    { text: "인생에서 실패한 사람 중 다수는 성공까지 남았다고 생각한 순간에 포기했다.", author: "토마스 에디슨" },
    { text: "기회는 우리에게 주어졌지만, 선택은 우리에게 달려 있다.", author: "랄프 왈도 에머슨" },
    { text: "지금 하는 일에 최선을 다하라.", author: "마하트마 간디" },
    { text: "승리하면 조금 알고, 패배하면 온통 안다고 한다.", author: "헬렌 켈러" },
    { text: "성공보다 성장하는 데 우리의 노력을 쓰자.", author: "아인슈타인(일화)" },
    { text: "삶에서 가장 위대한 영광은 넘어지지 않음이 아니라 일어설 때 있다.", author: "넬슨 만델라(연설)" },
    { text: "오늘이 그대의 전부다.", author: "래리 윈저드(일화)" },
    { text: "행복은 줄 때 커진다.", author: "프랭클린 루스벨트(격언)" },
    { text: "작은 시작이 큰 변화를 만든다.", author: "복음서 격언" },
    {
      text: "우리 안에 있는 장애물은 대부분 ‘사실’이 아니라 ‘항복’이라는 단어 속에 있다.",
      author: "리처드 바크민스터 풀러",
    },
    { text: "멈추지 않는 한 얼마나 천천히 가든 상관없다.", author: "공자(통용 인용)" },
  ];

  // ----- DOM 참조 (index.html id와 대응) -----

  const quoteEl = document.getElementById("quote");
  const authorEl = document.getElementById("author");
  const panelEl = document.getElementById("quotePanel");
  const btnNext = document.getElementById("btnNext");
  const btnCopy = document.getElementById("btnCopy");
  const btnShare = document.getElementById("btnShare");
  const statusRegion = document.getElementById("statusRegion");
  const addForm = document.getElementById("addForm");
  const newQuoteText = document.getElementById("newQuoteText");
  const newQuoteAuthor = document.getElementById("newQuoteAuthor");
  const addFormError = document.getElementById("addFormError");
  const emptyListMsg = document.getElementById("emptyListMsg");
  const userQuoteList = document.getElementById("userQuoteList");

  /**
   * 통합 목록(내장 + 사용자)에서 현재 카드에 보이는 문장의 인덱스.
   * pickRandomIndex(..., true)에서 직전과 같은 인덱스가 나오지 않도록 씁니다.
   * @type {number}
   */
  let currentIndex = -1;

  // ----- 사용자 명언(localStorage) -----

  /** 저장된 사용자 명언 배열 읽기 — 깨진 JSON·형식 오류 시 빈 배열 */
  /** @returns {{ text: string, author: string, id?: string }[]} */
  function loadUserQuotes() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (x) {
        return x && typeof x.id === "string" && typeof x.text === "string" && typeof x.author === "string";
      });
    } catch (_) {
      return [];
    }
  }

  /** 사용자 명언 전체를 저장 — 할당량 초과 등 실패 시 상태 메시지로 안내 */
  /** @param {Array<{ id: string, text: string, author: string }>} list */
  function saveUserQuotes(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {
      setStatus("저장 공간을 사용할 수 없어요. 브라우저 설정을 확인해 주세요.");
    }
  }

  /** 내장 명언만 객체 형태로 복사 (원본 배열 불변 유지) */
  /** @returns {{ text: string, author: string }[]} 내장 명언 고정 순서 스냅샷 */
  function getBuiltinMerged() {
    return BUILTIN_QUOTES.map(function (q) {
      return { text: q.text, author: q.author };
    });
  }

  /**
   * 화면에 랜덤으로 뽑을 “후보 목록” — 항상 [내장 전체 … 사용자 전체] 순서
   * 사용자 항목만 id가 붙어 삭제 시 구분에 사용합니다.
   */
  /** @returns {{ text: string, author: string, id?: string }[]} */
  function getMergedList() {
    return getBuiltinMerged().concat(
      loadUserQuotes().map(function (u) {
        return { text: u.text, author: u.author, id: u.id };
      })
    );
  }

  /** 문구+저자 정규화 후 문자열로 비교해 “같은 명언”인지 판별 (중복 저장 방지) */
  /** @param {string} text @param {string} author */
  function fingerprint(text, author) {
    return text.trim().replace(/\s+/g, " ").toLowerCase() + "\n" + author.trim().toLowerCase();
  }

  // ----- 난수 인덱스 (연속으로 같은 카드가 나오지 않게) -----

  /**
   * Math.random 기반 인덱스; excludeCurrent일 때는 currentIndex와 같으면 다시 뽑음
   * @param {boolean} excludeCurrent 연속 같은 문장 회피
   * @returns {number}
   */
  function pickRandomIndex(list, excludeCurrent) {
    var n = list.length;
    if (n <= 0) return -1;
    if (n === 1) return 0;
    var idx;
    do {
      idx = Math.floor(Math.random() * n);
    } while (excludeCurrent && idx === currentIndex);
    return idx;
  }

  // ----- 표시 영역 · 페이드 인 -----

  /**
   * CSS 애니메이션 재실행 트릭: 클래스 제거 → 리플로우 → 다음 프레임에 다시 추가
   * (매번 “다음 명언” 클릭 시 페이드가 다시 보이도록)
   */
  function playFadeIn() {
    panelEl.classList.remove("is-visible");
    void panelEl.offsetWidth;
    requestAnimationFrame(function () {
      panelEl.classList.add("is-visible");
    });
  }

  /** 통합 목록의 index번째 항목을 #quote / #author에 반영하고 페이드 인 */
  /** @param {number} index @param {{ text: string, author: string }[]} list */
  function applyQuoteAt(index, list) {
    if (index < 0 || index >= list.length) {
      quoteEl.textContent = "표시할 명언이 없어요.";
      authorEl.textContent = "";
      return;
    }
    var item = list[index];
    quoteEl.textContent = item.text;
    authorEl.textContent = item.author;
    currentIndex = index;
    playFadeIn();
  }

  /** “다음 명언” — 통합 목록에서 난수 인덱스, 직전과 같은 카드는 피함 */
  function showRandomQuote() {
    var list = getMergedList();
    if (list.length === 0) {
      quoteEl.textContent = "등록된 명언이 없어요.";
      authorEl.textContent = "";
      return;
    }
    var idx = pickRandomIndex(list, true);
    applyQuoteAt(idx, list);
  }

  /** 복사·공유에 넣을 한 줄 문자열 ("본문" — 저자) */
  function getShareText() {
    var q = quoteEl.textContent || "";
    var a = authorEl.textContent || "";
    if (!q.trim()) return "";
    var line = "\"" + q + "\" — " + (a.trim() ? a : "작자 미상");
    return line;
  }

  function setStatus(msg) {
    statusRegion.textContent = msg || "";
  }

  // ----- 복사 (Clipboard API + 구형 폴백) -----

  /** HTTPS가 아닌 환경 등에서 document.execCommand('copy')용 숨김 textarea */
  function copyFallback(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }

  /** 클립보드 복사 — 성공·실패 메시지는 #statusRegion에 */
  async function copyCurrentQuote() {
    var text = getShareText();
    if (!text.trim()) {
      setStatus("복사할 내용이 없어요.");
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (!copyFallback(text)) {
        throw new Error("clipboard");
      }
      setStatus("클립보드에 복사했습니다.");
    } catch (_) {
      setStatus("복사를 지원하지 않는 환경이에요. 텍스트를 직접 선택해 보세요.");
    }
  }

  // ----- 공유(Web Share) · 폴백 X 인텐트 -----

  /**
   * navigator.share 지원 시 OS 공유 시트, 미지원·실패 시 트위터 인텐트 URL 새 탭
   * 사용자가 공유 시트에서 취소하면 AbortError로 처리
   */
  async function shareOrTweet() {
    var text = getShareText();
    if (!text.trim()) {
      setStatus("공유할 명언이 없어요.");
      return;
    }
    var title = document.title || "명언 카드";

    if (navigator.share) {
      try {
        await navigator.share({ title: title, text: text });
        setStatus("공유 시트를 이용했거나 공유했습니다.");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") {
          setStatus("공유를 취소했습니다.");
          return;
        }
      }
    }

    var twitter =
      "https://twitter.com/intent/tweet?text=" +
      encodeURIComponent(text) +
      "&url=" +
      encodeURIComponent(location.href.split("#")[0]);
    window.open(twitter, "_blank", "noopener,noreferrer");
    setStatus("X(구 트위터) 작성 화면을 열었습니다.");
  }

  // ----- 폼 검증 · 사용자 명언 추가 -----

  function validateAndTrim(text, author) {
    var t = text.trim();
    var au = author.trim();
    return { ok: !!(t.length && au.length), text: t, author: au };
  }

  function setFormValidity(showError, msg) {
    addFormError.textContent = msg || "";
    var inv = !!(showError && msg);
    newQuoteText.setAttribute("aria-invalid", inv ? "true" : "false");
    newQuoteAuthor.setAttribute("aria-invalid", inv ? "true" : "false");
  }

  /** 내장·저장 전체에서 동일 fingerprint가 있으면 true (중복 저장 거절) */
  function isDuplicateInAll(text, author) {
    var fp = fingerprint(text, author);
    var merged = getMergedList();
    for (var i = 0; i < merged.length; i++) {
      if (fingerprint(merged[i].text, merged[i].author) === fp) return true;
    }
    return false;
  }

  /** #userQuoteList 동적 생성 — 빈 목록이면 안내 문구 표시 */
  function renderUserList() {
    var user = loadUserQuotes();
    userQuoteList.innerHTML = "";

    emptyListMsg.classList.toggle("is-hidden", user.length > 0);

    user.forEach(function (item) {
      var li = document.createElement("li");
      li.dataset.id = item.id;

      var body = document.createElement("div");
      body.className = "user-quote-body";
      var qEl = document.createElement("q");
      qEl.textContent = item.text;
      body.appendChild(qEl);
      li.appendChild(body);

      var meta = document.createElement("p");
      meta.className = "user-quote-meta";
      meta.textContent = "— " + item.author;
      li.appendChild(meta);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-delete";
      btn.textContent = "삭제";
      btn.setAttribute("aria-label", "저장 명언 삭제: " + item.text.slice(0, 40));
      btn.addEventListener("click", function () {
        removeUserQuote(item.id);
      });
      li.appendChild(btn);

      userQuoteList.appendChild(li);
    });
  }

  /**
   * id로 한 건만 삭제 후 목록 갱신; 남은 명언이 있으면 새 카드로 다시 랜덤
   * @param {string} id
   */
  function removeUserQuote(id) {
    var list = loadUserQuotes().filter(function (x) {
      return x.id !== id;
    });
    saveUserQuotes(list);
    renderUserList();
    setStatus("목록에서 삭제했습니다.");
    var merged = getMergedList();
    if (!merged.length) {
      quoteEl.textContent = "표시할 명언이 없어요.";
      authorEl.textContent = "";
      panelEl.classList.remove("is-visible");
      void panelEl.offsetWidth;
      return;
    }
    showRandomQuote();
  }

  // ----- 이벤트 연결 -----

  addForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var parsed = validateAndTrim(newQuoteText.value, newQuoteAuthor.value);

    if (!parsed.ok) {
      setFormValidity(true, "명언과 저자를 모두 입력해 주세요. 공백만으로는 저장할 수 없어요.");
      return;
    }
    setFormValidity(false, "");

    // 동일 문구+저자가 이미 있으면 저장하지 않음
    if (isDuplicateInAll(parsed.text, parsed.author)) {
      setFormValidity(true, "이미 있는 명언입니다. 다른 문구로 저장해 보세요.");
      return;
    }

    // 고유 id — crypto 없으면 타임스탬프+난수로 대체
    var uuid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "uq_" + Date.now() + "_" + Math.random().toString(16).slice(2);

    var next = loadUserQuotes().concat([{ id: uuid, text: parsed.text, author: parsed.author }]);
    saveUserQuotes(next);
    newQuoteText.value = "";
    newQuoteAuthor.value = "";
    renderUserList();
    setStatus("내 목록에 저장했습니다.");
  });

  btnNext.addEventListener("click", showRandomQuote);
  btnCopy.addEventListener("click", function () {
    copyCurrentQuote();
  });
  btnShare.addEventListener("click", function () {
    shareOrTweet();
  });

  // ----- 초기화 -----

  /** 첫 화면: 저장 목록 그리기 + 통합 목록에서 임의 1건 표시 */
  function bootstrap() {
    renderUserList();
    var merged = getMergedList();
    if (merged.length === 0) {
      quoteEl.textContent = "기본 명언을 불러올 수 없어요.";
      authorEl.textContent = "";
      return;
    }
    currentIndex = -1;
    var idx = pickRandomIndex(merged, false);
    applyQuoteAt(idx, merged);
  }

  bootstrap();
})();
