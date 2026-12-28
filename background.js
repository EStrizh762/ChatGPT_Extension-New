
"use strict";

// Настраиваем открытие боковой панели по нажатию на иконку
chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({
      openPanelOnActionClick: true
    });

    console.log("Browser AI Agent: боковая панель подключена.");
  } catch (error) {
    console.error("Ошибка настройки панели:", error);
  }
});

// Восстанавливаем поведение при запуске браузера
chrome.runtime.onStartup.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({
      openPanelOnActionClick: true
    });
  } catch (error) {
    console.error("Ошибка запуска панели:", error);
  }
});
