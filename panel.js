
"use strict";

const pageTitle = document.getElementById("pageTitle");
const readPageButton = document.getElementById("readPage");
const sendTaskButton = document.getElementById("sendTask");
const taskInput = document.getElementById("task");
const messages = document.getElementById("messages");
const status = document.getElementById("status");

const STORAGE_KEY = "browserAiConversation";
const MAX_MESSAGES = 200;

let conversation = [];
let saveQueue = Promise.resolve();

// Отображение сообщения в чате
function renderMessage(text, type = "assistant") {
  const message = document.createElement("div");
  message.className = `message ${type}`;
  message.textContent = text;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

// Сохранение истории в Chrome Storage
function saveConversation() {
  const snapshot = conversation.slice(-MAX_MESSAGES);

  saveQueue = saveQueue
    .then(() => chrome.storage.local.set({
      [STORAGE_KEY]: snapshot
    }))
    .catch((error) => {
      console.error("Ошибка сохранения истории:", error);
    });

  return saveQueue;
}

// Добавление сообщения и сохранение истории
function addMessage(text, type = "assistant") {
  const safeType = type === "user" ? "user" : "assistant";

  conversation.push({
    text: String(text),
    type: safeType
  });

  if (conversation.length > MAX_MESSAGES) {
    conversation = conversation.slice(-MAX_MESSAGES);
    messages.replaceChildren();

    conversation.forEach((item) => {
      renderMessage(item.text, item.type);
    });
  } else {
    renderMessage(String(text), safeType);
  }

  saveConversation();
}

// Восстановление истории при открытии панели
async function restoreConversation() {
  try {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    const savedMessages = data[STORAGE_KEY];

    if (!Array.isArray(savedMessages)) {
      return;
    }

    conversation = savedMessages
      .filter((item) =>
        item &&
        typeof item.text === "string" &&
        (item.type === "user" || item.type === "assistant")
      )
      .slice(-MAX_MESSAGES);

    messages.replaceChildren();

    conversation.forEach((item) => {
      renderMessage(item.text, item.type);
    });

  } catch (error) {
    console.error("Ошибка восстановления истории:", error);
    status.textContent = "Ошибка истории";
  }
}

// Получение активной вкладки Chrome
async function getActiveTab() {
  const tabs = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true
  });

  if (!tabs.length || !tabs[0].id) {
    throw new Error("Не удалось определить активную вкладку.");
  }

  return tabs[0];
}

// Чтение текущей страницы
async function readCurrentPage() {
  try {
    status.textContent = "Читаю...";
    pageTitle.textContent = "Получаю содержимое страницы...";

    const tab = await getActiveTab();

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        title: document.title,
        url: location.href,
        text: document.body.innerText.slice(0, 12000)
      })
    });

    const page = results[0].result;

    pageTitle.textContent = page.title;

    addMessage(
      `Страница прочитана: ${page.title}\n\n${page.text.slice(0, 2500)}`,
      "assistant"
    );

    status.textContent = "Готово";

  } catch (error) {
    pageTitle.textContent = "Не удалось прочитать страницу.";
    status.textContent = "Ошибка";

    addMessage(`Ошибка: ${error.message}`, "assistant");
  }
}

// Отправка задания
function sendTask() {
  const task = taskInput.value.trim();

  if (!task) {
    return;
  }

  addMessage(task, "user");

  taskInput.value = "";

  addMessage(
    "Задание принято. Подключение ИИ-модели и механизм выполнения команд настроим на следующем этапе.",
    "assistant"
  );

  taskInput.focus();
}

// Инициализация панели
async function initializePanel() {
  // На время восстановления блокируем управление
  readPageButton.disabled = true;
  sendTaskButton.disabled = true;
  taskInput.disabled = true;

  await restoreConversation();

  // Подключаем обработчики
  readPageButton.addEventListener("click", readCurrentPage);
  sendTaskButton.addEventListener("click", sendTask);

  // Enter — отправить, Shift + Enter — новая строка
  taskInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendTask();
    }
  });

  readPageButton.disabled = false;
  sendTaskButton.disabled = false;
  taskInput.disabled = false;

  if (status.textContent !== "Ошибка истории") {
    status.textContent = "Готов";
  }
}

initializePanel();
