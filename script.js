const stageLabels = {
  before: "Before landing",
  month: "First month",
  semester: "First semester",
  crisis: "When stuck",
};

const tagLabels = {
  arrival: "Arrival",
  belonging: "Belonging",
  money: "Money",
  language: "Language",
  visa: "Visa uncertainty",
};

const seedQuestions = [
  {
    question: "How do I find housing without knowing the rental language yet?",
    context: "I am arriving alone and every listing asks for documents I do not have.",
    stage: "before",
    answers: [
      "Ask the university housing team for a template message and a document checklist. It also helps to inspect places with someone already onshore if you can.",
    ],
  },
  {
    question: "What do people actually do when tutorials feel impossible to speak in?",
    context: "I understand the reading, but I freeze when everyone talks quickly.",
    stage: "semester",
    answers: [
      "Try preparing one sentence before class and saying it early. The goal is not perfect English; it is entering the room before anxiety gets louder.",
    ],
  },
  {
    question: "Is it normal to feel guilty spending money on myself here?",
    context: "My family helped me come, and every purchase feels like a calculation.",
    stage: "month",
    answers: [
      "Very normal. Budgeting can include care for yourself too, because staying well is part of making the study plan possible.",
    ],
  },
  {
    question: "Who can I talk to if visa stress is affecting my sleep?",
    context: "I do not want to tell my parents because they will panic.",
    stage: "crisis",
    answers: [
      "Contact student wellbeing and the international student office together. One can support your health, the other can explain process without guessing.",
    ],
  },
];

const storage = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
};

let questions = normalizeQuestions(storage.get("elsewhereQuestions", seedQuestions));
let activeStage = "before";

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((element) => {
  revealObserver.observe(element);
});

document.querySelectorAll(".filter-chip").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.remove("active"));
    button.classList.add("active");

    const filter = button.dataset.filter;
    document.querySelectorAll(".story-card").forEach((card) => {
      const matches = filter === "all" || card.dataset.tags.includes(filter);
      card.classList.toggle("hidden", !matches);
    });
  });
});

document.querySelectorAll(".journey-tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".journey-tab").forEach((tab) => tab.classList.remove("active"));
    button.classList.add("active");
    activeStage = button.dataset.stage;
    renderQuestions();
  });
});

function renderQuestions() {
  const list = document.querySelector("#questionList");
  const matching = questions
    .map((item, index) => ({ ...item, index }))
    .filter((item) => item.stage === activeStage);

  list.innerHTML = matching
    .map(
      (item) => `
        <article class="question-card" data-question-index="${item.index}">
          <h3>${escapeHTML(item.question)}</h3>
          <p>${escapeHTML(item.context)}</p>
          ${renderAnswers(item.answers)}
          <div class="question-actions">
            <div class="question-meta">
              <span>${stageLabels[item.stage]}</span>
              <span>${item.answers.length} lived answers</span>
            </div>
            <button class="text-button answer-toggle" type="button">Answer question</button>
          </div>
          <form class="answer-form">
            <label>
              Your answer
              <textarea name="answer" rows="3" required maxlength="320" placeholder="Share a practical answer, a lived detail, or a campus resource."></textarea>
            </label>
            <button class="button primary" type="submit">Post answer</button>
          </form>
        </article>
      `
    )
    .join("");
}

document.querySelector("#questionForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  questions = [
    {
      question: form.get("question").trim(),
      context: form.get("context").trim() || "No extra context yet.",
      stage: form.get("stage"),
      answers: [],
    },
    ...questions,
  ];

  activeStage = form.get("stage");
  document.querySelectorAll(".journey-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.stage === activeStage);
  });
  storage.set("elsewhereQuestions", questions);
  event.currentTarget.reset();
  renderQuestions();
});

document.querySelector("#storyForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const tag = form.get("tag");
  const story = document.createElement("article");
  story.className = "story-card";
  story.dataset.tags = tag;
  story.dataset.meta = "Community post · Draft";
  story.dataset.fullStory = form.get("excerpt").trim();
  story.innerHTML = `
    <p class="tagline">${tagLabels[tag]}</p>
    <h3>${escapeHTML(form.get("title").trim())}</h3>
    <p>${escapeHTML(form.get("excerpt").trim())}</p>
    <footer>
      <span>Community post · Draft</span>
      <button type="button" class="text-button">Open</button>
    </footer>
  `;

  document.querySelector("#storyGrid").prepend(story);
  document.querySelector(".filter-chip[data-filter='all']").click();
  event.currentTarget.reset();
});

document.querySelector("#questionList").addEventListener("click", (event) => {
  const toggle = event.target.closest(".answer-toggle");
  if (!toggle) return;

  const card = toggle.closest(".question-card");
  const form = card.querySelector(".answer-form");
  form.classList.toggle("open");
  toggle.textContent = form.classList.contains("open") ? "Hide answer box" : "Answer question";
});

document.querySelector("#questionList").addEventListener("submit", (event) => {
  if (!event.target.classList.contains("answer-form")) return;
  event.preventDefault();

  const card = event.target.closest(".question-card");
  const index = Number(card.dataset.questionIndex);
  const form = new FormData(event.target);
  questions[index].answers.unshift(form.get("answer").trim());
  storage.set("elsewhereQuestions", questions);
  renderQuestions();
});

document.querySelector("#storyGrid").addEventListener("click", (event) => {
  const button = event.target.closest(".text-button");
  if (!button) return;

  const card = button.closest(".story-card");
  openStory(card);
});

document.querySelector(".modal-close").addEventListener("click", () => {
  document.querySelector("#storyModal").close();
});

function openStory(card) {
  document.querySelector("#modalTag").textContent = card.querySelector(".tagline").textContent;
  document.querySelector("#modalTitle").textContent = card.querySelector("h3").textContent;
  document.querySelector("#modalMeta").textContent = card.dataset.meta || "Community story";
  document.querySelector("#modalBody").textContent = card.dataset.fullStory || card.querySelector("p:not(.tagline)").textContent;
  document.querySelector("#storyModal").showModal();
}

function renderAnswers(answers) {
  if (!answers.length) {
    return "";
  }

  return `
    <div class="answer-list">
      ${answers
        .slice(0, 2)
        .map((answer) => `<p class="answer-item">${escapeHTML(answer)}</p>`)
        .join("")}
    </div>
  `;
}

function normalizeQuestions(items) {
  return items.map((item) => ({
    ...item,
    answers: Array.isArray(item.answers)
      ? item.answers
      : Array.from({ length: Number(item.answers) || 0 }, (_, index) =>
          index === 0 ? "Earlier community answer placeholder." : `Community answer ${index + 1}.`
        ),
  }));
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[character];
  });
}

renderQuestions();
