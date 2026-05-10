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
};

const seedQuestions = [
  {
    question: "How do I find housing without knowing the rental language yet?",
    context: "I am arriving alone and every listing asks for documents I do not have.",
    stage: "before",
    answers: 8,
  },
  {
    question: "What do people actually do when tutorials feel impossible to speak in?",
    context: "I understand the reading, but I freeze when everyone talks quickly.",
    stage: "semester",
    answers: 11,
  },
  {
    question: "Is it normal to feel guilty spending money on myself here?",
    context: "My family helped me come, and every purchase feels like a calculation.",
    stage: "month",
    answers: 6,
  },
  {
    question: "Who can I talk to if visa stress is affecting my sleep?",
    context: "I do not want to tell my parents because they will panic.",
    stage: "crisis",
    answers: 4,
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

let questions = storage.get("elsewhereQuestions", seedQuestions);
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
  const matching = questions.filter((item) => item.stage === activeStage);

  list.innerHTML = matching
    .map(
      (item) => `
        <article class="question-card">
          <h3>${escapeHTML(item.question)}</h3>
          <p>${escapeHTML(item.context)}</p>
          <div class="question-meta">
            <span>${stageLabels[item.stage]}</span>
            <span>${item.answers} lived answers</span>
          </div>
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
      answers: 0,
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
