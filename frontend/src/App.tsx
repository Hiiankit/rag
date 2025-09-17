"use client";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import {
  ArrowPathIcon,
  PlusIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

interface Message {
  user: string;
  bot: string;
  status?: "pending" | "sent" | "failed";
}

interface Session {
  id: string;
  history: Message[];
}

export default function Chat() {
  const [query, setQuery] = useState("");
  const [chat, setChat] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [isBotTyping, setIsBotTyping] = useState(false);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  // Load sessions from localStorage
  useEffect(() => {
    const storedSessions = localStorage.getItem("chatSessions");
    if (storedSessions) setSessions(JSON.parse(storedSessions));
  }, []);

  // Save sessions to localStorage
  useEffect(() => {
    localStorage.setItem("chatSessions", JSON.stringify(sessions));
  }, [sessions]);

  const sendMessage = async () => {
    if (!query.trim()) return;

    const userMsg: Message = { user: query, bot: "" };
    setChat((prev) => [...prev, userMsg]);
    setQuery("");

    let sessionId = activeSession || uuidv4();
    if (!activeSession) setActiveSession(sessionId);

    const existingSession = sessions.find((s) => s.id === sessionId);
    const updatedHistory = [...(existingSession?.history || []), userMsg];

    setSessions((prev) => [
      ...prev.filter((s) => s.id !== sessionId),
      { id: sessionId, history: updatedHistory },
    ]);

    try {
      // 👉 Bot starts typing
      setIsBotTyping(true);

      const res = await axios.post("http://localhost:5000/chat", {
        sessionId,
        query: userMsg.user,
      });

      const botMsg: Message = { user: "", bot: res.data.response };
      const finalHistory = [...updatedHistory, botMsg];

      setChat(finalHistory);
      setSessions((prev) => [
        ...prev.filter((s) => s.id !== sessionId),
        { id: sessionId, history: finalHistory },
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      // 👉 Bot finished typing
      setIsBotTyping(false);
    }
  };

  const resetChat = () => {
    setChat([]);
    if (activeSession) {
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession ? { ...s, history: [] } : s))
      );
    }
  };

  const selectSession = (sessionId: string) => {
    const session = sessions.find((s) => s.id === sessionId);
    if (session) {
      setChat(session.history);
      setActiveSession(sessionId);
    }
  };

  const deleteSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    // If deleting active session → reset
    if (activeSession === sessionId) {
      setActiveSession(null);
      setChat([]);
    }
  };

  const newChat = () => {
    const newId = uuidv4();
    setActiveSession(newId);
    setChat([]);
    setSessions((prev) => [...prev, { id: newId, history: [] }]);
  };

  return (
    <div className="flex min-h-screen bg-black text-white">
      {/* Session History */}
      <div className="w-1/4 bg-gray-900 p-4 flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Sessions</h2>
          <button
            onClick={newChat}
            title="New Chat"
            className="p-2 rounded hover:bg-gray-700"
          >
            <PlusIcon className="h-5 w-5 text-white" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`flex items-center justify-between p-2 mb-2 rounded cursor-pointer truncate ${
                session.id === activeSession ? "bg-blue-700" : "hover:bg-gray-700"
              }`}
            >
              {/* Click to select session */}
              <span
                className="flex-1 truncate"
                onClick={() => selectSession(session.id)}
              >
                {session.history[0]?.user || "New Session"}
              </span>
              {/* Delete button */}
              <button
                onClick={() => deleteSession(session.id)}
                className="ml-2 p-1 hover:bg-gray-600 rounded"
                title="Delete Session"
              >
                <XMarkIcon className="h-4 w-4 text-red-400" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center bg-gray-800 p-4 sticky top-0 z-10">
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
            RAG Chatbot
          </h1>
          <button
            onClick={resetChat}
            title="Reset Chat"
            className="p-2 rounded hover:bg-gray-700"
          >
            <ArrowPathIcon className="h-6 w-6 text-white" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
          {chat.map((msg, i) => (
            <div key={i} className="flex flex-col gap-1">
              {msg.user && (
                <div className="flex justify-end">
                  <div className="bg-green-600 text-white p-3 rounded-3xl max-w-[70%]">
                    {msg.user}
                  </div>
                </div>
              )}
              {msg.bot && (
                <div className="flex justify-start">
                  <div className="bg-gray-700 text-white p-3 rounded-3xl max-w-[70%]">
                    {msg.bot}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Show typing dots only when bot is generating */}
          {isBotTyping && (
            <div className="flex justify-start">
              <div className="bg-gray-700 text-white p-3 rounded-3xl max-w-[70%] flex gap-1">
                <span>•</span>
                <span>•</span>
                <span>•</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        <div className="flex p-4 gap-2 bg-gray-800">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your question..."
            className="flex-1 p-4 rounded-full bg-gray-700 text-white placeholder-gray-400 focus:outline-none"
          />
          <button
            onClick={sendMessage}
            className="px-6 py-4 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
