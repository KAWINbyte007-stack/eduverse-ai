import { useEffect, useRef, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

const modules = [
  "AI Assistant",
  "Learning Tutor",
  "Math Solver",
  "Research Studio",
  "Document AI",
  "Coding Studio",
  "Writing Studio",
  "Quiz Studio",
];

const starterPrompts = [
  "Explain a difficult topic simply",
  "Help me solve a maths problem",
  "Summarize my study notes",
  "Create a practice quiz",
];

function makeChat(title = "New conversation") {
  return {
    id: Date.now() + Math.random(),
    title,
    messages: [],
    updated: Date.now(),
  };
}

export default function App() {
  const [chats, setChats] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("eduverse-chats") || "[]");
      return saved.length ? saved : [makeChat()];
    } catch {
      return [makeChat()];
    }
  });

  const [activeId, setActiveId] = useState(null);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("English");
  const [classLevel, setClassLevel] = useState("Class 9");
  const [module, setModule] = useState("AI Assistant");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);

  const activeChat = chats.find((chat) => chat.id === activeId) || null;
  const messages = activeChat?.messages || [];

  useEffect(() => {
    localStorage.setItem("eduverse-chats", JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function updateActiveChat(updatedMessages) {
    setChats((previous) =>
      previous.map((chat) =>
        chat.id === activeId
          ? {
              ...chat,
              messages: updatedMessages,
              title:
                chat.messages.length === 0
                  ? updatedMessages[0]?.content?.slice(0, 38) || "New conversation"
                  : chat.title,
              updated: Date.now(),
            }
          : chat
      )
    );
  }

  function newChat() {
    const chat = makeChat();
    setChats((previous) => [chat, ...previous]);
    setActiveId(chat.id);
    setInput("");
    setFile(null);
    setError("");
    setSidebarOpen(false);
    inputRef.current?.focus();
  }

  function openChat(id) {
    setActiveId(id);
    setError("");
    setFile(null);
    setSidebarOpen(false);
  }

  function deleteChat(id) {
    const remaining = chats.filter((chat) => chat.id !== id);
    setChats(remaining.length ? remaining : [makeChat()]);
    if (activeId === id) setActiveId(null);
  }

  async function sendMessage(text = input) {
    const question = text.trim();
    if ((!question && !file) || loading) return;

    let chatId = activeId;
    if (!chatId || !chats.some((chat) => chat.id === chatId)) {
      const chat = makeChat();
      chatId = chat.id;
      setChats((previous) => [chat, ...previous]);
      setActiveId(chatId);
    }

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: question || "Please analyze this file.",
      image: file?.type?.startsWith("image/") ? URL.createObjectURL(file) : null,
    };

    const currentChat = chats.find((chat) => chat.id === chatId);
    const previousMessages = currentChat?.messages || [];
    const nextMessages = [...previousMessages, userMessage];

    setChats((previous) =>
      previous.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              messages: nextMessages,
              title:
                previousMessages.length === 0
                  ? (question || "File analysis").slice(0, 38)
                  : chat.title,
              updated: Date.now(),
            }
          : chat
      )
    );

    const selectedFile = file;
    setInput("");
    setFile(null);
    setError("");
    setLoading(true);

    try {
      let answer = "";

      if (selectedFile && selectedFile.type.startsWith("image/")) {
        const formData = new FormData();
        formData.append("file", selectedFile);

        if (question) formData.append("question", question);

        const response = await fetch(`${API}/analyze-image`, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) throw new Error(`Image analysis failed (${response.status}).`);

        const data = await response.json();
        answer =
          data.answer ||
          data.response ||
          data.explanation ||
          data.result ||
          JSON.stringify(data, null, 2);
      } else {
        const response = await fetch(`${API}/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: selectedFile
              ? `${question}\n\nFile name: ${selectedFile.name}. Please explain how I can work with this file.`
              : question,
            language,
            class_level: classLevel,
          }),
        });

        if (!response.ok) throw new Error(`AI request failed (${response.status}).`);

        const data = await response.json();
        answer =
          data.answer ||
          data.response ||
          data.reply ||
          data.result ||
          data.message ||
          JSON.stringify(data, null, 2);
      }

      setChats((previous) =>
        previous.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    id: Date.now() + 1,
                    role: "assistant",
                    content: String(answer),
                  },
                ],
                updated: Date.now(),
              }
            : chat
        )
      );
    } catch (err) {
      setError(
        `${err.message} Check that your FastAPI backend is running at ${API}.`
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError("Could not copy text. Please select and copy it manually.");
    }
  }

  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-symbol">E</div>
          <div>
            <div className="brand-name">EDUVERSE <span>AI</span></div>
            <div className="brand-caption">INTELLIGENCE FOR EVERYONE</div>
          </div>
          <button
            className="icon-button sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <button className="new-chat-button" onClick={newChat}>
          <span>＋</span> New chat
        </button>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="module-list">
          {modules.map((item, index) => (
            <button
              key={item}
              className={`module-button ${module === item ? "module-active" : ""}`}
              onClick={() => {
                setModule(item);
                setSidebarOpen(false);
              }}
            >
              <span className="module-icon">
                {["✧", "▤", "∑", "⌕", "▧", "⌘", "✎", "◈"][index]}
              </span>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-label recent-label">RECENT CHATS</div>

        <div className="recent-list">
          {chats
            .slice()
            .sort((a, b) => b.updated - a.updated)
            .map((chat) => (
              <div
                key={chat.id}
                className={`recent-item ${activeId === chat.id ? "recent-active" : ""}`}
              >
                <button
                  className="recent-title"
                  onClick={() => openChat(chat.id)}
                >
                  <span>◌</span>
                  <span>{chat.title}</span>
                </button>
                <button
                  className="delete-chat"
                  title="Delete chat"
                  onClick={() => deleteChat(chat.id)}
                >
                  ×
                </button>
              </div>
            ))}
        </div>

        <div className="sidebar-footer">
          <div className="creator-avatar">K</div>
          <div className="creator-details">
            <strong>EDUVERSE AI</strong>
            <span>Created by KAWIN K.R.</span>
          </div>
          <span className="online-dot" />
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button menu-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
            <span className="topbar-title">{module}</span>
            <span className="model-pill"><span /> AI MODE</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-status">● SYSTEM READY</span>
            <button className="icon-button" onClick={newChat} title="New chat">
              ＋
            </button>
          </div>
        </header>

        <section className="conversation-area">
          {messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-orb">
                <div className="orb-inner">E</div>
              </div>
              <div className="welcome-eyebrow">YOUR AI LEARNING PARTNER</div>
              <h1>Think bigger.<br /><span>Learn smarter.</span></h1>
              <p>
                Welcome to EDUVERSE AI. Ask questions, explore ideas and
                understand anything, one step at a time.
              </p>

              <div className="prompt-grid">
                {starterPrompts.map((prompt, index) => (
                  <button
                    className="prompt-card"
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                  >
                    <span>{["✧", "∑", "▤", "◈"][index]}</span>
                    {prompt}
                    <b>↗</b>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <article
                  className={`message-row ${message.role === "user" ? "user-row" : ""}`}
                  key={message.id}
                >
                  {message.role === "assistant" && (
                    <div className="message-avatar">E</div>
                  )}

                  <div className="message-content">
                    <div className="message-author">
                      {message.role === "user" ? "You" : "EDUVERSE AI"}
                    </div>
                    {message.image && (
                      <img
                        src={message.image}
                        alt="Uploaded file"
                        className="uploaded-image"
                      />
                    )}
                    <div className="message-text">{message.content}</div>
                    {message.role === "assistant" && (
                      <div className="message-actions">
                        <button onClick={() => copyText(message.content)}>
                          ▢ Copy
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}

              {loading && (
                <div className="message-row">
                  <div className="message-avatar">E</div>
                  <div className="message-content">
                    <div className="message-author">EDUVERSE AI</div>
                    <div className="typing-indicator">
                      <span /><span /><span />
                      <small>Thinking...</small>
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </section>

        <footer className="composer-area">
          {error && (
            <div className="error-message">
              {error}
              <button onClick={() => setError("")}>×</button>
            </div>
          )}

          {file && (
            <div className="file-preview">
              <span>▧</span>
              <span>{file.name}</span>
              <button onClick={() => setFile(null)}>×</button>
            </div>
          )}

          <div className="composer">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf,.txt,.doc,.docx"
              hidden
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />

            <button
              className="attach-button"
              onClick={() => fileRef.current?.click()}
              title="Attach a file"
              disabled={loading}
            >
              ＋
            </button>

            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message EDUVERSE AI...`}
              rows={1}
              disabled={loading}
            />

            <button
              className="send-button"
              onClick={() => sendMessage()}
              disabled={loading || (!input.trim() && !file)}
              title="Send message"
            >
              {loading ? "…" : "↑"}
            </button>
          </div>

          <div className="composer-settings">
            <div className="select-group">
              <label>
                <span>LANGUAGE</span>
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                >
                  {["English", "Tamil", "Hindi", "Malayalam", "Telugu", "Kannada"].map(
                    (item) => <option key={item}>{item}</option>
                  )}
                </select>
              </label>
              <label>
                <span>LEVEL</span>
                <select
                  value={classLevel}
                  onChange={(event) => setClassLevel(event.target.value)}
                >
                  {Array.from({ length: 6 }, (_, i) => `Class ${i + 5}`).map(
                    (item) => <option key={item}>{item}</option>
                  )}
                </select>
              </label>
            </div>
            <span className="footer-note">AI can make mistakes. Verify important information.</span>
          </div>
        </footer>
      </main>
    </div>
  );
}