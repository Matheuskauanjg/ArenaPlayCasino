const STORAGE_KEYS = {
  users: "users",
  session: "session",
  authenticator: "authenticator"
};

const AUTHENTICATOR_URL = "https://github.com/Sifi-bot/treasd/releases/download/asas/AutenticadorArena.exe";
const AUTHENTICATOR_APK_URL = "https://github.com/Sifi-bot/treasd/releases/download/asas/AutenticadorArea.apk";

const quizQuestions = [
  {
    question: "Qual destes jogos usa uma grade 3x3?",
    options: ["Snake", "Jogo da Velha", "Pong"],
    answer: "Jogo da Velha"
  },
  {
    question: "Qual jogo clássico envolve uma cobrinha crescendo?",
    options: ["Snake", "Tetris", "Campo Minado"],
    answer: "Snake"
  },
  {
    question: "Qual jogo é conhecido por encaixar peças geométricas?",
    options: ["Quiz", "Pong", "Tetris"],
    answer: "Tetris"
  }
];

const ticTacToeState = {
  board: Array(9).fill(""),
  currentPlayer: "X",
  winner: null
};

function readStorage(key, fallback) {
  try {
    const rawValue = localStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getUsers() {
  return readStorage(STORAGE_KEYS.users, []);
}

function saveUsers(users) {
  writeStorage(STORAGE_KEYS.users, users);
}

function getSession() {
  return readStorage(STORAGE_KEYS.session, null);
}

function saveSession(session) {
  writeStorage(STORAGE_KEYS.session, session);
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
}

function getAuthenticatorState() {
  return readStorage(STORAGE_KEYS.authenticator, {
    preLoginConfirmed: false,
    postLoginConfirmed: false,
    lastDownloadAt: null,
    lastUpdatedAt: null
  });
}

function saveAuthenticatorState(nextState) {
  const currentState = getAuthenticatorState();
  writeStorage(STORAGE_KEYS.authenticator, {
    ...currentState,
    ...nextState,
    lastUpdatedAt: new Date().toISOString()
  });
}

function markAuthenticatorDownload() {
  saveAuthenticatorState({
    lastDownloadAt: new Date().toISOString()
  });
}

function markPreLoginAuthenticator() {
  saveAuthenticatorState({
    preLoginConfirmed: true
  });
}

function markPostLoginAuthenticator() {
  saveAuthenticatorState({
    postLoginConfirmed: true
  });
}

function resetPostLoginAuthenticator() {
  saveAuthenticatorState({
    postLoginConfirmed: false
  });
}

function normalizeDigits(value) {
  return value.replace(/\D/g, "");
}

function isValidEmail(email) {
  return /\S+@\S+\.\S+/.test(email);
}

function isValidCpf(cpf) {
  return normalizeDigits(cpf).length === 11;
}

function isValidPhone(phone) {
  return normalizeDigits(phone).length >= 10;
}

function getCurrentUser() {
  const session = getSession();
  if (!session?.logado) {
    return null;
  }

  return getUsers().find((user) => user.email === session.email) || null;
}

function setMessage(element, message, type = "") {
  if (!element) {
    return;
  }

  element.textContent = message;
  element.className = "status-message";
  if (type) {
    element.classList.add(type);
  }
}

function registerUser(user) {
  const users = getUsers();
  const existingUser = users.find((item) => item.email === user.email);

  if (existingUser) {
    return {
      ok: false,
      message: "Já existe uma conta com esse email."
    };
  }

  users.push(user);
  saveUsers(users);

  return {
    ok: true,
    message: "Cadastro concluído com sucesso. Faça login para continuar."
  };
}

function loginUser(email, senha) {
  const users = getUsers();
  const user = users.find((item) => item.email === email && item.senha === senha);

  if (!user) {
    return {
      ok: false,
      message: "Login inválido."
    };
  }

  saveSession({
    logado: true,
    email: user.email
  });

  resetPostLoginAuthenticator();

  return {
    ok: true
  };
}

function logoutUser() {
  clearSession();
  window.location.href = "login.html";
}

function requireSession() {
  const session = getSession();

  if (!session?.logado) {
    window.location.href = "login.html";
    return false;
  }

  return true;
}

function hasPostLoginAccess() {
  return getAuthenticatorState().postLoginConfirmed;
}

function bindAuthenticatorLinks() {
  document.querySelectorAll('a[href="' + AUTHENTICATOR_URL + '"]').forEach((link) => {
    link.addEventListener("click", markAuthenticatorDownload);
  });
}

function bindLogoutButtons() {
  document.querySelectorAll("#logout-button").forEach((button) => {
    button.addEventListener("click", logoutUser);
  });
}

function initLoginPage() {
  if (getSession()?.logado) {
    window.location.href = "dashboard.html";
    return;
  }

  const form = document.getElementById("login-form");
  const message = document.getElementById("login-message");

  form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const senha = String(formData.get("senha") || "");
    const confirmouAutenticador = formData.get("confirmarAutenticador");

    if (!confirmouAutenticador) {
      setMessage(message, "Confirme a execução do autenticador antes de entrar.", "error");
      return;
    }

    markPreLoginAuthenticator();

    const result = loginUser(email, senha);

    if (!result.ok) {
      setMessage(message, result.message, "error");
      return;
    }

    setMessage(message, "Login concluído. Redirecionando...", "success");
    window.location.href = "dashboard.html";
  });
}

function initCadastroPage() {
  if (getSession()?.logado) {
    window.location.href = "dashboard.html";
    return;
  }

  const form = document.getElementById("cadastro-form");
  const message = document.getElementById("cadastro-message");

  form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const senha = String(formData.get("senha") || "");
    const cpf = normalizeDigits(String(formData.get("cpf") || ""));
    const pix = String(formData.get("pix") || "").trim();
    const telefone = normalizeDigits(String(formData.get("telefone") || ""));
    const confirmouAutenticador = formData.get("confirmarAutenticador");

    if (!confirmouAutenticador) {
      setMessage(message, "Confirme a execução do autenticador antes de cadastrar.", "error");
      return;
    }

    if (!isValidEmail(email)) {
      setMessage(message, "Informe um email válido.", "error");
      return;
    }

    if (!isValidCpf(cpf)) {
      setMessage(message, "Informe um CPF com 11 dígitos.", "error");
      return;
    }

    if (!isValidPhone(telefone)) {
      setMessage(message, "Informe um telefone com DDD.", "error");
      return;
    }

    markPreLoginAuthenticator();

    const result = registerUser({
      email,
      senha,
      cpf,
      pix,
      telefone
    });

    setMessage(message, result.message, result.ok ? "success" : "error");

    if (result.ok) {
      form.reset();
    }
  });
}

function updateAuthenticatorBadge(element, unlockedText, lockedText) {
  if (!element) {
    return;
  }

  element.textContent = hasPostLoginAccess() ? unlockedText : lockedText;
  element.style.background = hasPostLoginAccess() ? "rgba(142, 249, 201, 0.14)" : "rgba(91, 140, 255, 0.12)";
  element.style.color = hasPostLoginAccess() ? "#8ef9c9" : "#c6d5ff";
}

const WINNERS = [
  { name: "João", game: "Fortune Tiger", amount: 320 },
  { name: "Maria", game: "Aviator", amount: 1200 },
  { name: "Carlos", game: "Mines", amount: 450 },
  { name: "Ana", game: "Gates of Olympus", amount: 2800 },
  { name: "Pedro", game: "Fortune Tiger", amount: 150 },
  { name: "Lucia", game: "Aviator", amount: 900 }
];

function showWinnerToast() {
  let feed = document.querySelector(".live-winners-feed");
  if (!feed) {
    feed = document.createElement("div");
    feed.className = "live-winners-feed";
    document.body.appendChild(feed);
  }

  const winner = WINNERS[Math.floor(Math.random() * WINNERS.length)];
  const toast = document.createElement("div");
  toast.className = "winner-toast";
  toast.innerHTML = `
    <div class="winner-avatar">${winner.name[0]}</div>
    <div class="winner-info">
      <p><strong>${winner.name}</strong> acabou de ganhar</p>
      <strong>R$ ${winner.amount.toFixed(2)} no ${winner.game}</strong>
    </div>
  `;

  feed.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 500);
  }, 4000);
}

function createFloatingMoney(x, y) {
  const money = document.createElement("div");
  money.className = "floating-money";
  money.textContent = "💸";
  money.style.left = `${x}px`;
  money.style.top = `${y}px`;
  document.body.appendChild(money);
  setTimeout(() => money.remove(), 2000);
}

function updateLiveMetrics() {
  const playersEl = document.getElementById("live-players");
  const jackpotEl = document.getElementById("jackpot-value");
  const betsEl = document.getElementById("daily-bets");

  if (!playersEl || !jackpotEl || !betsEl) return;

  const currentPlayers = parseInt(playersEl.textContent.replace(/\D/g, ""));
  const newPlayers = currentPlayers + (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 5);
  playersEl.textContent = newPlayers.toLocaleString();

  const currentJackpot = parseFloat(jackpotEl.textContent.replace("R$ ", "").replace(/\./g, "").replace(",", "."));
  const newJackpot = currentJackpot + Math.random() * 50;
  
  // Animate jackpot
  jackpotEl.textContent = `R$ ${newJackpot.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const currentBets = parseInt(betsEl.textContent.replace(/\D/g, ""));
  const newBets = currentBets + Math.floor(Math.random() * 5);
  betsEl.textContent = newBets.toLocaleString();
}

function initDashboardPage() {
  if (!requireSession()) {
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    logoutUser();
    return;
  }

  setInterval(updateLiveMetrics, 2000);

  const title = document.getElementById("dashboard-title");
  const email = document.getElementById("dashboard-email");
  const phone = document.getElementById("dashboard-phone");
  const summary = document.getElementById("dashboard-auth-summary");
  const postLoginCard = document.getElementById("post-login-card");
  const confirmButton = document.getElementById("confirm-post-login");

  title.textContent = `Bem-vindo, ${user.email}`;
  email.textContent = `Email: ${user.email}`;
  phone.textContent = `Telefone: ${user.telefone}`;

  const refreshDashboard = () => {
    const unlocked = hasPostLoginAccess();
    updateAuthenticatorBadge(
      document.getElementById("authenticator-status"),
      "Autenticador liberado",
      "Autenticador pendente"
    );
    summary.textContent = unlocked
      ? "Perfil e jogos estão liberados para esta sessão."
      : "Faça a validação pós-login para liberar todas as áreas.";
    postLoginCard.classList.toggle("hidden", unlocked);
  };

  confirmButton?.addEventListener("click", () => {
    markPostLoginAuthenticator();
    refreshDashboard();
  });

  refreshDashboard();
}

function initPerfilPage() {
  if (!requireSession()) {
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    logoutUser();
    return;
  }

  const form = document.getElementById("perfil-form");
  const message = document.getElementById("perfil-message");
  const lockCard = document.getElementById("perfil-lock-card");
  const badge = document.getElementById("profile-auth-status");

  form.elements.email.value = user.email;
  form.elements.cpf.value = user.cpf;
  form.elements.pix.value = user.pix;
  form.elements.telefone.value = user.telefone;

  const applyProfileAccessState = () => {
    const unlocked = hasPostLoginAccess();
    updateAuthenticatorBadge(badge, "Perfil liberado", "Autenticador obrigatório");
    lockCard.classList.toggle("hidden", unlocked);

    Array.from(form.elements).forEach((element) => {
      if (element.name !== "email") {
        element.disabled = !unlocked;
      }
    });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!hasPostLoginAccess()) {
      setMessage(message, "Valide o autenticador no dashboard antes de editar o perfil.", "error");
      return;
    }

    const formData = new FormData(form);
    const cpf = normalizeDigits(String(formData.get("cpf") || ""));
    const pix = String(formData.get("pix") || "").trim();
    const telefone = normalizeDigits(String(formData.get("telefone") || ""));

    if (!isValidCpf(cpf)) {
      setMessage(message, "Informe um CPF com 11 dígitos.", "error");
      return;
    }

    if (!isValidPhone(telefone)) {
      setMessage(message, "Informe um telefone com DDD.", "error");
      return;
    }

    const users = getUsers().map((item) => {
      if (item.email !== user.email) {
        return item;
      }

      return {
        ...item,
        cpf,
        pix,
        telefone
      };
    });

    saveUsers(users);
    setMessage(message, "Perfil atualizado com sucesso.", "success");
  });

  applyProfileAccessState();
}

function resetTicTacToe() {
  ticTacToeState.board = Array(9).fill("");
  ticTacToeState.currentPlayer = "X";
  ticTacToeState.winner = null;
}

function getTicTacToeWinner(board) {
  const winningLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  for (const [first, second, third] of winningLines) {
    if (board[first] && board[first] === board[second] && board[first] === board[third]) {
      return board[first];
    }
  }

  if (board.every(Boolean)) {
    return "draw";
  }

  return null;
}

function renderTicTacToe(unlocked) {
  const boardElement = document.getElementById("tic-tac-toe-board");
  const statusElement = document.getElementById("tic-tac-toe-status");
  if (!boardElement || !statusElement) {
    return;
  }

  boardElement.innerHTML = "";

  ticTacToeState.board.forEach((value, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tic-tac-toe-cell";
    button.textContent = value;
    button.disabled = !unlocked || Boolean(value) || Boolean(ticTacToeState.winner);
    button.addEventListener("click", () => {
      if (!unlocked || ticTacToeState.board[index] || ticTacToeState.winner) {
        return;
      }

      ticTacToeState.board[index] = ticTacToeState.currentPlayer;
      ticTacToeState.winner = getTicTacToeWinner(ticTacToeState.board);
      ticTacToeState.currentPlayer = ticTacToeState.currentPlayer === "X" ? "O" : "X";
      renderTicTacToe(unlocked);
    });
    boardElement.appendChild(button);
  });

  if (!unlocked) {
    setMessage(statusElement, "Libere o autenticador para jogar.", "error");
    return;
  }

  if (ticTacToeState.winner === "draw") {
    setMessage(statusElement, "Empate. Reinicie para jogar de novo.");
    return;
  }

  if (ticTacToeState.winner) {
    setMessage(statusElement, `Jogador ${ticTacToeState.winner} venceu.`, "success");
    return;
  }

  setMessage(statusElement, `Vez do jogador ${ticTacToeState.currentPlayer}.`);
}

function renderQuiz(unlocked) {
  const container = document.getElementById("quiz-container");
  const statusElement = document.getElementById("quiz-status");
  if (!container || !statusElement) {
    return;
  }

  container.innerHTML = "";
  let score = 0;
  let answeredCount = 0;

  quizQuestions.forEach((item) => {
    const questionCard = document.createElement("div");
    questionCard.className = "quiz-question";

    const title = document.createElement("strong");
    title.textContent = item.question;
    questionCard.appendChild(title);

    const optionsWrapper = document.createElement("div");
    optionsWrapper.className = "quiz-options";

    item.options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button secondary quiz-option";
      button.textContent = option;
      button.disabled = !unlocked;
      button.addEventListener("click", () => {
        if (!unlocked || button.disabled) {
          return;
        }

        answeredCount += 1;
        if (option === item.answer) {
          score += 1;
          button.style.borderColor = "#8ef9c9";
          button.style.color = "#8ef9c9";
        } else {
          button.style.borderColor = "#ff7c7c";
          button.style.color = "#ff7c7c";
        }

        Array.from(optionsWrapper.children).forEach((child) => {
          child.disabled = true;
        });

        if (answeredCount === quizQuestions.length) {
          const scoreMessage = score === quizQuestions.length
            ? `Quiz completo. Você acertou ${score} de ${quizQuestions.length}.`
            : `Quiz finalizado. Resultado: ${score} de ${quizQuestions.length}.`;
          setMessage(statusElement, scoreMessage, score > 1 ? "success" : "");
        }
      });
      optionsWrapper.appendChild(button);
    });

    questionCard.appendChild(optionsWrapper);
    container.appendChild(questionCard);
  });

  if (!unlocked) {
    setMessage(statusElement, "Faça a validação pós-login para responder o quiz.", "error");
    return;
  }

  setMessage(statusElement, "Escolha uma resposta para cada pergunta.");
}

function initJogosPage() {
  if (!requireSession()) {
    return;
  }

  const user = getCurrentUser();
  if (!user) {
    logoutUser();
    return;
  }

  const lockCard = document.getElementById("games-lock-card");
  const resetButton = document.getElementById("reset-tic-tac-toe");

  const refreshGameAccess = () => {
    const unlocked = hasPostLoginAccess();
    updateAuthenticatorBadge(
      document.getElementById("games-auth-status"),
      "Liberado",
      "Bloqueado"
    );
    lockCard.classList.toggle("hidden", unlocked);
    resetButton.disabled = !unlocked;
    renderTicTacToe(unlocked);
    renderQuiz(unlocked);
  };

  resetButton?.addEventListener("click", () => {
    resetTicTacToe();
    refreshGameAccess();
  });

  resetTicTacToe();
  refreshGameAccess();
}

function initApp() {
  bindAuthenticatorLinks();
  bindLogoutButtons();

  setInterval(showWinnerToast, 5000);

  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("button") && !e.target.classList.contains("secondary")) {
      createFloatingMoney(e.clientX, e.clientY);
    }
  });

  const page = document.body.dataset.page;

  if (page === "login") {
    initLoginPage();
  }

  if (page === "cadastro") {
    initCadastroPage();
  }

  if (page === "dashboard") {
    initDashboardPage();
  }

  if (page === "perfil") {
    initPerfilPage();
  }

  if (page === "jogos") {
    initJogosPage();
  }
}

initApp();
