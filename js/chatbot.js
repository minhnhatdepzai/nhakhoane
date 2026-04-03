// chatbot.js - Panda Nha Khoa chỉ trả lời về Nha Khoa Nhật & đặt lịch

(function () {
  if (window.__pandaChatInited) return;
  window.__pandaChatInited = true;

  const API_URL = "http://127.0.0.1:5000/api/chat"; // backend Flask

  // ===== Helper tạo element =====
  function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  // ===== Tạo UI =====
  function createUI() {
    // Nút launcher
    const launcher = el("button", "panda-launcher", "");
    launcher.id = "panda-chat-launcher";

    const img = document.createElement("img");
    img.src = "/image/panda_chatbot.png"; // icon của bạn
    img.alt = "Panda Chatbot";
    launcher.appendChild(img);

    // Khung chat
    const win = el("div", "panda-hidden");
    win.id = "panda-chat-window";

    // Header
    const header = el("div", "panda-chat-header");

    const headerLeft = el("div", "panda-chat-header-left");
    const avatarWrap = el("div", "panda-chat-header-avatar");
    const avaImg = document.createElement("img");
    avaImg.src = "/image/panda_chatbot.png";
    avaImg.alt = "Panda";
    avatarWrap.appendChild(avaImg);

    const titleWrap = el("div");
    const title = el("div", "panda-chat-header-title", "Panda Nha Khoa");
    const sub = el(
      "div",
      "panda-chat-header-sub",
      "AI demo – chỉ nói về Nha Khoa Nhật & đặt lịch"
    );
    titleWrap.appendChild(title);
    titleWrap.appendChild(sub);

    headerLeft.appendChild(avatarWrap);
    headerLeft.appendChild(titleWrap);

    const closeBtn = el("button", "panda-chat-header-close", "×");
    closeBtn.type = "button";

    header.appendChild(headerLeft);
    header.appendChild(closeBtn);

    // Messages
    const messages = el("div", "panda-chat-messages");
    messages.id = "panda-chat-messages";

    // Input
    const inputWrap = el("form", "panda-chat-input");
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Nhập câu hỏi về nha khoa...";
    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.textContent = "Gửi";

    inputWrap.appendChild(input);
    inputWrap.appendChild(sendBtn);

    win.appendChild(header);
    win.appendChild(messages);
    win.appendChild(inputWrap);

    document.body.appendChild(launcher);
    document.body.appendChild(win);

    return { launcher, win, messages, input, sendBtn, closeBtn };
  }

  const ui = createUI();
  const { launcher, win, messages, input, sendBtn, closeBtn } = ui;

  let hasGreeted = false;
  let isOpen = false;

  function scrollBottom() {
    messages.scrollTop = messages.scrollHeight;
  }

  function addBot(text) {
    const div = el("div", "panda-msg panda-msg-bot");
    div.textContent = text;
    messages.appendChild(div);
    scrollBottom();
  }

  function addUser(text) {
    const div = el("div", "panda-msg panda-msg-user");
    div.textContent = text;
    messages.appendChild(div);
    scrollBottom();
  }

  function addTyping() {
    const wrap = el("div", "panda-msg panda-msg-bot");
    wrap.id = "panda-typing-row";
    wrap.innerHTML =
      '<span class="panda-typing"><span></span><span></span><span></span></span>';
    messages.appendChild(wrap);
    scrollBottom();
  }

  function removeTyping() {
    const row = document.getElementById("panda-typing-row");
    if (row) row.remove();
  }

  function openChat() {
    if (isOpen) return;
    win.classList.remove("panda-hidden");
    isOpen = true;
    if (!hasGreeted) {
      addBot(
        "Xin chào 👋 Mình là Panda của Nha Khoa Nhật. Mình chỉ trả lời về dịch vụ nha khoa, giá, quy trình điều trị và đặt lịch tại phòng khám của bạn nhé."
      );
      hasGreeted = true;
    }
    input.focus();
  }

  function closeChat() {
    if (!isOpen) return;
    win.classList.add("panda-hidden");
    isOpen = false;
  }

  // Toggle khi bấm icon
  launcher.addEventListener("click", function (e) {
    // nếu đang kéo thì không toggle
    if (launcher.__dragging) return;
    if (isOpen) {
      closeChat();
    } else {
      openChat();
    }
  });

  closeBtn.addEventListener("click", function () {
    closeChat();
  });

  // ===== Gửi tin nhắn =====
  async function sendMessage(text) {
    if (!text.trim()) return;
    addUser(text.trim());
    input.value = "";
    input.focus();
    sendBtn.disabled = true;
    addTyping();

    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json();
      removeTyping();

      if (!res.ok || !data.ok) {
        addBot(
          "Xin lỗi, Panda đang gặp khó khăn khi gọi AI. Bạn thử hỏi lại sau một chút nhé."
        );
      } else {
        addBot(data.reply || "Mình đã nhận câu hỏi nhưng chưa có câu trả lời phù hợp.");
      }
    } catch (err) {
      console.error(err);
      removeTyping();
      addBot(
        "Không kết nối được tới máy chủ AI (Flask). Hãy kiểm tra lại backend `app.py` đang chạy chưa nhé."
      );
    } finally {
      sendBtn.disabled = false;
    }
  }

  // Submit form
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      input.closest("form").dispatchEvent(new Event("submit"));
    }
  });

  ui.input.closest("form").addEventListener("submit", function (e) {
    e.preventDefault();
    sendMessage(input.value);
  });

  // ===== Kéo thả nút launcher =====
  (function enableDrag(btn) {
    let offsetX = 0;
    let offsetY = 0;
    let dragging = false;

    function onMouseDown(e) {
      dragging = true;
      btn.__dragging = true;
      btn.classList.add("dragging");
      const rect = btn.getBoundingClientRect();
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    }

    function onMouseMove(e) {
      if (!dragging) return;
      const x = e.clientX - offsetX;
      const y = e.clientY - offsetY;
      btn.style.left = x + "px";
      btn.style.top = y + "px";
      btn.style.right = "auto";
      btn.style.bottom = "auto";
    }

    function onMouseUp() {
      dragging = false;
      setTimeout(() => {
        btn.__dragging = false;
      }, 50);
      btn.classList.remove("dragging");
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    }

    btn.addEventListener("mousedown", onMouseDown);
  })(launcher);
})();
