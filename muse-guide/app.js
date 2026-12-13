/* 뮤즈 사용설명서 · interactions */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- toast ---------- */
  var toastEl = $("#toast");
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 1900);
  }

  /* ---------- copy ---------- */
  function copyText(text, msg) {
    var done = function () { toast(msg || "복사했어요. 뮤즈에 붙여 넣으세요!"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(text, done); });
    } else {
      fallback(text, done);
    }
  }
  function fallback(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { toast("복사가 막혔어요. 프롬프트를 직접 선택해 주세요."); }
    document.body.removeChild(ta);
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-copy]");
    if (!btn) return;
    var sel = btn.getAttribute("data-copy");
    var box = null;
    if (sel === ".prompt") box = btn.closest(".tpl") && btn.closest(".tpl").querySelector(".prompt");
    else if (sel === ".tk-p") box = btn.closest(".tk") && btn.closest(".tk").querySelector(".tk-p");
    else box = $(sel);
    if (!box) return;
    var text = box.dataset.copyText || box.textContent;
    copyText(text.trim(), btn.getAttribute("data-copy-msg"));
    // 버튼 자체에 '복사됨!' 피드백
    var done = btn.getAttribute("data-copied");
    if (done) {
      if (!btn.dataset.orig) btn.dataset.orig = btn.textContent.trim();
      btn.textContent = done;
      btn.classList.add("is-copied");
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(function () {
        btn.textContent = btn.dataset.orig;
        btn.classList.remove("is-copied");
      }, 1600);
    }
  });

  /* ---------- template open / close ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-toggle]");
    if (!t) return;
    var card = t.closest(".tpl");
    var open = card.classList.toggle("open");
    t.textContent = open ? "접기" : "펼쳐 보기";
  });

  /* ---------- template filters ---------- */
  var chips = $$(".chip[data-filter]");
  var tpls = $$(".tpl");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.getAttribute("data-filter");
      chips.forEach(function (c) { c.classList.toggle("is-on", c === chip); });
      tpls.forEach(function (card) {
        card.classList.toggle("filtered-out", f !== "all" && card.getAttribute("data-cat") !== f);
      });
    });
  });

  /* ---------- mobile menu ---------- */
  var menuBtn = $("#menuBtn");
  var mobileNav = $("#mobileNav");
  function closeMenu() {
    if (!mobileNav || !menuBtn) return;
    mobileNav.classList.remove("open");
    mobileNav.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
  }
  if (menuBtn && mobileNav) {
    mobileNav.hidden = false;
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      mobileNav.classList.toggle("open", !open);
    });
    $$("a", mobileNav).forEach(function (a) { a.addEventListener("click", closeMenu); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1024) closeMenu(); });
  }

  /* ---------- scroll spy ---------- */
  var navLinks = $$(".nav a");
  var spyTargets = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
  if ("IntersectionObserver" in window && spyTargets.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    spyTargets.forEach(function (s) { io.observe(s); });
  }

  /* ---------- builder ---------- */
  var bShot = $("#bShot"), bSubject = $("#bSubject"), bScene = $("#bScene"),
      bStyle = $("#bStyle"), bFormat = $("#bFormat"), bOut = $("#bOut"), bNeg = $("#bNeg");

  function buildPrompt() {
    if (!bOut) return;
    var subject = (bSubject.value || "").trim() || "주인공";
    var negs = $$("input:checked", bNeg).map(function (i) { return i.value; });
    var parts = [];
    parts.push("주인공: " + subject);
    parts.push("샷: " + bShot.value);
    parts.push("배경·조명: " + bScene.value);
    parts.push("스타일: " + bStyle.value);
    parts.push("비율: " + bFormat.value);
    if (negs.length) parts.push("넣지 말 것: " + negs.join(", "));
    bOut.textContent = parts.join("\n");
  }
  if (bOut) {
    [bShot, bScene, bStyle, bFormat].forEach(function (el) { el.addEventListener("change", buildPrompt); });
    bSubject.addEventListener("input", buildPrompt);
    bNeg.addEventListener("change", buildPrompt);
    buildPrompt();
  }

  /* ---------- quiz ---------- */
  var QUIZ = [
    {
      q: "지금 뮤즈로 가장 하고 싶은 일은?",
      opts: [
        { label: "팔로워·조회수가 붙는 콘텐츠 만들기", tags: ["video", "card"] },
        { label: "브랜드나 제품을 예쁘게 보여 주기", tags: ["product"] },
        { label: "글과 자료를 빠르게 정리하기", tags: ["doc"] },
        { label: "내 캐릭터와 세계관 쌓기", tags: ["character"] }
      ]
    },
    {
      q: "지금 손에 있는 재료는?",
      opts: [
        { label: "내 캐릭터나 얼굴 사진이 있다", tags: ["character"] },
        { label: "제품 사진이 있다", tags: ["product"] },
        { label: "글·자료·문서가 있다", tags: ["doc"] },
        { label: "아직 아무것도 없다", tags: ["card", "video"] }
      ]
    },
    {
      q: "원하는 결과물의 모양은?",
      opts: [
        { label: "정지 이미지 한 장", tags: ["character", "product"] },
        { label: "10~15초짜리 짧은 영상", tags: ["video"] },
        { label: "여러 장으로 이어지는 세트", tags: ["card"] },
        { label: "표·문서·대시보드", tags: ["doc"] }
      ]
    },
    {
      q: "한 번에 쓸 수 있는 시간은?",
      opts: [
        { label: "10분 남짓", tags: ["card"] },
        { label: "30분 정도", tags: ["product", "video"] },
        { label: "1시간 이상 넉넉히", tags: ["character", "doc"] }
      ]
    }
  ];

  var RESULTS = {
    character: {
      emoji: "🧑‍🎨",
      name: "캐릭터 감독",
      line: "같은 얼굴로 여러 장을 뽑는 쪽이에요. 한 번 얼굴을 고정해 두면 그다음부터는 장면만 바꾸면 됩니다.",
      steps: [
        "캐릭터 얼굴이 잘 나온 사진 1장을 정본으로 정한다",
        "템플릿 1번으로 장면만 바꿔 4컷을 만든다",
        "마음에 드는 컷의 장면 묘사를 메모해 다음 편에 재사용한다"
      ],
      prompt: "[얼굴 참고 이미지]의 인물을 그대로 유지해 줘. 얼굴형, 눈·코·입 비율, 헤어스타일과 색, 피부톤은 바꾸지 마.\n\n바꿀 것은 장면 하나뿐이야: [장면]. 카메라: 3/4 각도, 가슴 위 클로즈업. 스타일: [프리미엄 광고 사진], 얕은 심도.\n\n참고 이미지에 없는 사람·소품·글자는 넣지 마. 얼굴이 조금이라도 달라지면 다시 그려 줘.",
      tpls: [["t1", "같은 얼굴로 장면 바꾸기"], ["t2", "포즈만 마네킹에서 복사"], ["t6", "블로그 대표 이미지"]]
    },
    card: {
      emoji: "🗂️",
      name: "카드뉴스 편집장",
      line: "짧은 시간에 여러 장을 뽑는 쪽이에요. 표지·사실·반전·행동 제안 네 장이면 한 편이 완성됩니다.",
      steps: [
        "한 편에 담을 메시지를 한 문장으로 정한다",
        "템플릿 5번으로 4장을 한 번에 뽑는다",
        "글자가 깨진 장만 다시 뽑고, 나머지는 그대로 쓴다"
      ],
      prompt: "인스타 카드뉴스 4장을 한 세트로 만들어 줘. 4:5 비율, 네 장 모두 같은 레이아웃과 같은 색, 문구만 달라.\n\n1장(표지): [훅 문장]\n2장: [핵심 사실]\n3장: [반전 또는 숫자]\n4장: [행동 제안 + 저장 유도]\n\n본문은 2줄 이내, 글자는 한글 맞춤법과 자간까지 정확하게, 깨짐 없이.",
      tpls: [["t5", "카드뉴스 4장 세트"], ["t3", "와이드 인용 카드"], ["t9", "릴스 커버 3안"]]
    },
    product: {
      emoji: "📸",
      name: "제품 쇼터",
      line: "제품 사진이 이미 있다면 절반은 끝난 거예요. 여섯 칸으로 나눠 지시하면 편차가 확 줄어듭니다.",
      steps: [
        "제품의 재질·색·각도를 한 줄로 정리한다",
        "템플릿 4번으로 스튜디오 컷을 뽑는다",
        "로고 없이 뽑아 두고 브랜드는 편집에서 얹는다"
      ],
      prompt: "[제품]의 프리미엄 제품 광고 사진을 만들어 줘. 세로 4:5, 8K 수준의 마감.\n\n1) 외관: 3/4 각도, 스튜디오 조명이 반사되는 표면 결.\n2) 동적 요소: [은은한 먼지 입자가 빛을 받아 떠다님].\n3) 장식: [바닥에 고인 빛 웅덩이] 하나만.\n4) 배경·조명: 미드나잇 블루에서 앰버로 이어지는 그라데이션.\n5) 품질: 사실적인 재질감, 정확한 비율, 시네마틱 하이라이트.\n6) 금지: 브랜드 로고·글자·임의 텍스트·노이즈.",
      tpls: [["t4", "제품 사진 6단 구조"], ["t8", "제품 15초 쇼케이스"], ["t6", "블로그 대표 이미지"]]
    },
    video: {
      emoji: "🎬",
      name: "숏폼 연출가",
      line: "10초 안에 사건 하나가 보이면 됩니다. 캐릭터 외형을 먼저 고정하고, 사건을 순서대로 쌓으세요.",
      steps: [
        "캐릭터 외형 5개 값(머리·안경·옷·신발·체형)을 고정한다",
        "템플릿 7번으로 10초 컷을 뽑는다",
        "'대사 없음'으로 뽑아 자막을 따로 얹는다"
      ],
      prompt: "10초 세로 영상(9:16)을 만들어 줘. 주인공은 [캐릭터], 외형은 머리·안경·정장 색·신발까지 고정하고 바꾸지 마.\n\n배경은 거대한 [스마트폰 화면 속 X 타임라인], 캐릭터는 그 위를 걷는 미니어처 크기.\n사건: 1) 거대한 알림이 떨어진다 2) 캐릭터가 알림 더미를 밀고 올라간다 3) 알림이 터지듯 흩날린다 4) 캐릭터가 그 위에 선다.\n\n카메라: 역동적인 무빙. 오디오: 경쾌한 알림음, 밝은 오케스트라, 대사 없음.",
      tpls: [["t7", "10초 캐릭터 숏폼"], ["t8", "제품 15초 쇼케이스"], ["t9", "릴스 커버 3안"]]
    },
    doc: {
      emoji: "🔎",
      name: "리서치 실장",
      line: "조사·요약·표가 필요한 쪽이에요. '확인 안 됨'을 표시하게 해 두면 그럴듯한 거짓말이 줄어듭니다.",
      steps: [
        "주제와 기간, 원하는 형식(표/문서)을 정한다",
        "템플릿 10번으로 조사와 한 장 요약을 함께 시킨다",
        "출처 링크 2개 미만인 주장은 빼고 다시 시킨다"
      ],
      prompt: "다음 주제로 조사해서 1장 요약으로 정리해 줘: [주제].\n\n1) 한 줄 결론\n2) 근거 3개 - 각각 출처 링크\n3) 숫자로 보는 핵심 1개\n4) 반대 관점 1개\n5) 내가 직접 확인해야 할 것 1개\n\n확인되지 않은 내용은 '확인 안 됨'으로 표시하고 추측으로 채우지 마. 출처가 2개 미만인 주장은 빼. 표나 문서 아티팩트로 만들어 줘. 바로 발송·결제·게시는 하지 말고 초안만 보여 줘.",
      tpls: [["t10", "자료 조사 → 한 장 요약"], ["t12", "주간 지표 대시보드"], ["t11", "인스타 캡션 세트"]]
    }
  };

  var quizBody = $("#quizBody");
  var quizBar = $("#quizBar");
  var answers = [];

  function renderQuestion(i) {
    var item = QUIZ[i];
    if (quizBar) quizBar.style.width = ((i / QUIZ.length) * 100) + "%";
    var html = '<p class="q-step">Q' + (i + 1) + " / " + QUIZ.length + "</p>" +
      '<h3 class="q-title">' + item.q + "</h3>" +
      '<div class="q-opts">' +
      item.opts.map(function (o, k) {
        return '<button class="q-opt" data-i="' + i + '" data-k="' + k + '"><i>' + String.fromCharCode(65 + k) + "</i><span>" + o.label + "</span></button>";
      }).join("") +
      "</div>" +
      (i > 0 ? '<button class="q-back" data-back="1"><svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" style="display:inline-block;vertical-align:-1px;margin-right:5px"><path d="M7 2.5 3.5 6 7 9.5M3.5 6h5"/></svg>이전 질문</button>' : "");
    quizBody.innerHTML = html;
  }

  function finishQuiz() {
    if (quizBar) quizBar.style.width = "100%";
    var score = {};
    Object.keys(RESULTS).forEach(function (k) { score[k] = 0; });
    answers.forEach(function (opt) {
      opt.tags.forEach(function (t) { if (score[t] !== undefined) score[t] += 1; });
    });
    var best = null, bestScore = -1;
    answers.forEach(function (opt) {
      opt.tags.forEach(function (t) {
        if (score[t] > bestScore) { best = t; bestScore = score[t]; }
      });
    });
    var r = RESULTS[best] || RESULTS.card;
    quizBody.innerHTML =
      '<div class="result">' +
        '<div class="res-top"><span class="res-emoji" aria-hidden="true">' + r.emoji + "</span>" +
          '<span class="res-badge">나의 워크플로우</span>' +
          '<h3 class="res-name">' + r.name + "</h3></div>" +
        '<p class="res-line">' + r.line + "</p>" +
        '<ol class="res-steps">' + r.steps.map(function (s, i) {
          return "<li><b>" + (i + 1) + "</b><span>" + s + "</span></li>";
        }).join("") + "</ol>" +
        '<p style="font-size:12.5px;font-weight:700;color:#333B54;margin-top:6px">바로 쓸 시작 프롬프트</p>' +
        '<p class="res-prompt" id="resPrompt">' + r.prompt + "</p>" +
        '<div class="res-act">' +
          '<button class="btn btn-ink btn-sm" data-copy="#resPrompt">프롬프트 복사</button>' +
          '<button class="btn btn-line btn-sm" data-restart>다시 하기</button>' +
        "</div>" +
        '<div class="res-tpls">' + r.tpls.map(function (t) {
          return '<a href="#' + t[0] + '">' + t[1] + ' <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" style="display:inline-block"><path d="M2.5 6h7M6.4 2.9 9.5 6l-3.1 3.1"/></svg></a>';
        }).join("") + "</div>" +
      "</div>";
  }

  if (quizBody) {
    renderQuestion(0);
    quizBody.addEventListener("click", function (e) {
      var opt = e.target.closest(".q-opt");
      if (opt) {
        var i = Number(opt.getAttribute("data-i"));
        var k = Number(opt.getAttribute("data-k"));
        answers[i] = QUIZ[i].opts[k];
        answers.length = i + 1;
        if (i + 1 < QUIZ.length) renderQuestion(i + 1);
        else finishQuiz();
        return;
      }
      var back = e.target.closest("[data-back]");
      if (back) {
        var cur = answers.length - 1;
        if (cur > 0) { answers.length = cur; renderQuestion(cur); }
        return;
      }
      if (e.target.closest("[data-restart]")) {
        answers = [];
        renderQuestion(0);
      }
    });
  }

  /* ---------- gacha ---------- */
  var GACHA = [
    { c: "캐릭터", p: "첨부한 [얼굴 참고]의 인물을 그대로 유지하고, 바꿀 것은 표정 하나뿐이야. 눈썹과 입꼬리만 [지친 미소]로 바꿔 줘. 나머지 비율·헤어·조명은 동일하게." },
    { c: "카드뉴스", p: "[주제]로 4:5 카드뉴스 표지 한 장. 배경 [크림], 제목 [네이비] 굵은 고딕 3~4단어, 하단에 '1/4'. 여백 넉넉하게, 글자 깨짐 없이." },
    { c: "제품컷", p: "[제품]을 3/4 각도에서, 무광 받침 위에. 미드나잇 블루에서 앰버로 이어지는 그라데이션 배경, 스튜디오 조명 반사, 분리된 부드러운 그림자. 로고와 글자는 넣지 마." },
    { c: "숏폼", p: "10초 9:16 영상. [캐릭터]가 거대한 [책상 위 서류 더미]를 기어오른다. 사건: 미끄러짐 → 기어오르기 → 정상에서 손 들기. 카메라 무빙 역동적으로, 대사 없음." },
    { c: "문서", p: "[문서]를 3줄로 요약하고, 각 줄 옆에 원문 위치(페이지·문단)를 적어 줘. 확인할 수 없는 내용은 '확인 안 됨'으로 표시." },
    { c: "카드뉴스", p: "같은 레이아웃으로 [명언] 인용 카드 3장. 텍스트 2/3, 초상 1/3, 초상은 가장자리로 갈수록 배경에 녹아들게. 비율 16:9." },
    { c: "캐릭터", p: "이미지 2의 마네킹에서 포즈만 복사해 줘. 머리·팔·다리·카메라 각도만. 나무 재질과 관절, 빈 얼굴은 절대 넣지 마. 얼굴은 이미지 1 그대로." },
    { c: "숏폼", p: "15초 9:16 제품 영상. 매크로로 표면을 훑고 → 3/4 회전 → [물방울] 고속 촬영 → 로고 없는 정면 여백. 오디오는 낮은 신스 패드, 대사 없음." },
    { c: "업무", p: "지난주 [지표]를 표로 정리하고, 전주 대비 증감이 큰 항목 3개만 이유 후보와 함께 알려 줘. 추측은 '추측'이라고 표시해." },
    { c: "카드뉴스", p: "릴스 커버 3안: A [네이비 배경+라임 제목], B [크림 배경+손그림 밑줄], C [인물 클로즈업+흰 테두리 박스]. 9:16, 제목은 3단어, 상단 1/4 비우기." }
  ];
  var gachaBtn = $("#gachaBtn");
  var gachaOut = $("#gachaOut");
  var lastGacha = -1;
  if (gachaBtn && gachaOut) {
    gachaBtn.addEventListener("click", function () {
      var idx = Math.floor(Math.random() * GACHA.length);
      if (idx === lastGacha) idx = (idx + 1) % GACHA.length;
      lastGacha = idx;
      var g = GACHA[idx];
      gachaOut.innerHTML = '<span style="display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.14em;color:#D9F76A;margin-bottom:8px">' + g.c + "</span><br>" + g.p;
      gachaOut.dataset.copyText = g.p;
      gachaOut.animate(
        [{ opacity: 0.2, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 260, easing: "ease-out" }
      );
    });
  }

  /* ---------- 북마크 바 ---------- */
  (function () {
    var copyBtn = $("#bmkCopy");
    var howBtn = $("#bmkHow");
    var help = $("#bmkHelp");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyText(location.href.split("#")[0], "링크를 복사했어요. 브라우저에 붙여 저장하세요.");
      });
    }
    if (howBtn && help) {
      howBtn.addEventListener("click", function () {
        var open = howBtn.getAttribute("aria-expanded") === "true";
        howBtn.setAttribute("aria-expanded", String(!open));
        help.hidden = open;
        howBtn.textContent = open ? "북마크 방법" : "방법 접기";
      });
    }
  })();

  /* ---------- 실전 체크리스트 (localStorage) ---------- */
  (function () {
    var list = $("#chkList");
    if (!list) return;
    var KEY = "mg_chk_v1";
    var boxes = $$("input[data-chk]", list);
    var bar = $("#chkBar");
    var done = $("#chkDone");
    var msg = $("#chkMsg");
    var reset = $("#chkReset");

    function load() {
      try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
    }
    function save(arr) {
      try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
    }
    function paint() {
      var n = boxes.filter(function (b) { return b.checked; }).length;
      var total = boxes.length;
      if (bar) bar.style.width = (n / total * 100) + "%";
      if (done) done.textContent = n;
      if (msg) {
        msg.textContent =
          n === 0 ? "— 첫 번째부터 천천히" :
          n === total ? "— 준비 끝. 이제 시켜 보세요" :
          n >= total - 3 ? "— 거의 다 왔어요" :
          n >= 5 ? "— 절반 넘었습니다" : "— 좋아요, 계속";
      }
    }
    var saved = load();
    boxes.forEach(function (b) {
      if (saved.indexOf(b.getAttribute("data-chk")) !== -1) b.checked = true;
      b.addEventListener("change", function () {
        var arr = boxes.filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute("data-chk"); });
        save(arr);
        paint();
      });
    });
    if (reset) {
      reset.addEventListener("click", function () {
        boxes.forEach(function (b) { b.checked = false; });
        save([]);
        paint();
        toast("체크를 초기화했어요.");
      });
    }
    paint();
  })();

  /* ---------- 상황별 툴킷 필터 ---------- */
  (function () {
    var chips = $$(".chip[data-tk]");
    var cards = $$(".tk[data-tk]");
    if (!chips.length || !cards.length) return;
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var f = chip.getAttribute("data-tk");
        chips.forEach(function (c) { c.classList.toggle("is-on", c === chip); });
        cards.forEach(function (card) {
          card.classList.toggle("filtered-out", f !== "all" && card.getAttribute("data-tk") !== f);
        });
      });
    });
  })();

  /* ---------- 제휴/차단 판별표 ---------- */
  (function () {
    var list = $("#mxList");
    if (!list) return;
    var rows = $$(".mx-row", list);
    var chips = $$(".chip[data-mx]");
    var input = $("#mxSearch");
    var empty = $("#mxEmpty");
    var state = "all";

    function apply() {
      var q = (input && input.value || "").trim().toLowerCase();
      var shown = 0;
      rows.forEach(function (row) {
        var s = row.getAttribute("data-state");
        var hay = ((row.getAttribute("data-k") || "") + " " + row.textContent).toLowerCase();
        var okState = state === "all" || s === state;
        var okQuery = !q || hay.indexOf(q) !== -1;
        var show = okState && okQuery;
        row.classList.toggle("is-hidden", !show);
        if (show) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        state = chip.getAttribute("data-mx");
        chips.forEach(function (c) { c.classList.toggle("is-on", c === chip); });
        apply();
      });
    });
    if (input) input.addEventListener("input", apply);
    apply();
  })();

  /* ---------- visitor counter (TODAY / TOTAL) ---------- */
  (function () {
    var badge = $("#visitBadge");
    if (!badge) return;
    var todayEl = $("#visitToday");
    var totalEl = $("#visitTotal");
    var NS = "nabdeuk-muse-guide";
    var API = "https://abacus.jasoncameron.dev";
    var FLAG = "mg_visit_session_v1";
    var CACHE = "mg_visit_cache_v1";

    function kstDay() {
      var now = new Date();
      var kst = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60000);
      var m = kst.getMonth() + 1, d = kst.getDate();
      return "d-" + kst.getFullYear() + (m < 10 ? "0" + m : m) + (d < 10 ? "0" + d : d);
    }
    function fmt(n) {
      return (typeof n === "number" && isFinite(n)) ? n.toLocaleString("ko-KR") : "—";
    }
    function paint(today, total) {
      if (todayEl && typeof today === "number") todayEl.textContent = fmt(today);
      if (totalEl && typeof total === "number") totalEl.textContent = fmt(total);
      badge.dataset.state = "ready";
    }
    function cached() {
      try {
        var c = JSON.parse(localStorage.getItem(CACHE) || "null");
        if (c && c.day === kstDay() && typeof c.v === "number") paint(c.v, c.total);
      } catch (e) {}
    }
    function once(mode, key) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 5000) : null;
      return fetch(API + "/" + mode + "/" + NS + "/" + key, {
        cache: "no-store",
        signal: ctrl ? ctrl.signal : undefined,
        headers: { "Accept": "application/json" }
      }).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).then(function (j) {
        if (typeof j.value !== "number") throw new Error("bad payload");
        return j.value;
      });
    }
    function call(mode, key) {
      return once(mode, key).catch(function () {
        // A brand-new key can answer 404 on the very first simultaneous hit.
        return new Promise(function (res) { setTimeout(res, 350); })
          .then(function () { return once("hit", key); })
          .catch(function () { return once("get", key); });
      });
    }

    cached();

    var firstVisit = false;
    try {
      firstVisit = !sessionStorage.getItem(FLAG);
      if (firstVisit) sessionStorage.setItem(FLAG, "1");
    } catch (e) { firstVisit = true; }

    var mode = firstVisit ? "hit" : "get";
    var day = kstDay();
    Promise.allSettled([call(mode, day), call(mode, "total")]).then(function (res) {
      var today = res[0].status === "fulfilled" ? res[0].value : null;
      var total = res[1].status === "fulfilled" ? res[1].value : null;
      if (today === null && total === null) {
        badge.dataset.state = "error";
        badge.title = "방문자 수를 불러오지 못했어요";
        return;
      }
      if (today !== null) todayEl && (todayEl.textContent = fmt(today));
      if (total !== null) totalEl && (totalEl.textContent = fmt(total));
      badge.dataset.state = "ready";
      try {
        if (today !== null && total !== null) {
          localStorage.setItem(CACHE, JSON.stringify({ day: day, v: today, total: total }));
        }
      } catch (e) {}
    });
  })();

  /* ---------- AI 비서실 설치 가이드 다운로드 카운터 ---------- */
  (function () {
    var badge = $("#guideCount");
    if (!badge) return;
    var totalEl = $("#guideTotal");
    var todayEl = $("#guideToday");
    var link = $("#guideDownload");
    var API = "https://ai-office-relay-4hcr.onrender.com/api/public/guide-downloads";
    var CACHE = "aio_guide_count_v1";

    function fmt(n) {
      return (typeof n === "number" && isFinite(n)) ? n.toLocaleString("ko-KR") : "—";
    }
    function paint(data) {
      if (!data) return;
      if (typeof data.total === "number" && totalEl) totalEl.textContent = fmt(data.total);
      if (typeof data.today === "number" && todayEl) todayEl.textContent = fmt(data.today);
      badge.dataset.state = "ready";
      try { localStorage.setItem(CACHE, JSON.stringify({ t: data.total, d: data.today, at: Date.now() })); } catch (e) {}
    }
    function cached() {
      try {
        var c = JSON.parse(localStorage.getItem(CACHE) || "null");
        if (c && typeof c.t === "number") {
          if (totalEl) totalEl.textContent = fmt(c.t);
          if (todayEl && typeof c.d === "number") todayEl.textContent = fmt(c.d);
        }
      } catch (e) {}
    }
    function request(url, opts) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
      return fetch(url, Object.assign({ cache: "no-store", signal: ctrl ? ctrl.signal : undefined }, opts || {}))
        .then(function (r) {
          if (timer) clearTimeout(timer);
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        });
    }

    cached();
    request(API + "?t=" + Date.now())
      .then(paint)
      .catch(function () { badge.dataset.state = "error"; badge.title = "다운로드 수를 불러오지 못했습니다"; });

    if (link) {
      link.addEventListener("click", function () {
        // 다운로드는 링크 기본 동작으로 진행하고, 집계만 비동기로 보냅니다.
        var t = totalEl ? parseInt((totalEl.textContent || "").replace(/[^0-9]/g, ""), 10) : NaN;
        var d = todayEl ? parseInt((todayEl.textContent || "").replace(/[^0-9]/g, ""), 10) : NaN;
        if (!isNaN(t) && !isNaN(d)) paint({ total: t + 1, today: d + 1 });
        link.classList.add("is-hit");
        setTimeout(function () { link.classList.remove("is-hit"); }, 220);
        request(API, { method: "POST", keepalive: true })
          .then(paint)
          .catch(function () { /* 집계 실패는 다운로드에 영향 없음 */ });
      });
    }
  })();

})();

/* =========================================================
   v5 · 2026.12.13 — 맨 위로 플로팅 버튼
   일정 높이 이상 스크롤하면 나타나고, 누르면 부드럽게 최상단으로.
   ========================================================= */
(function () {
  var btn = document.getElementById("toTop");
  if (!btn) return;
  var on = false;

  function threshold() {
    return Math.max(520, Math.round(window.innerHeight * 0.85));
  }

  function update() {
    var show = window.scrollY > threshold();
    if (show === on) return;
    on = show;
    btn.classList.toggle("is-on", show);
    btn.setAttribute("aria-hidden", show ? "false" : "true");
    btn.tabIndex = show ? 0 : -1;
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();

  btn.addEventListener("click", function () {
    var reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } catch (e) {
      window.scrollTo(0, 0);
    }
  });
})();
