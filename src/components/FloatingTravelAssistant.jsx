import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import FlightCardList from "./FlightCardList";
import API_URL from "../config/api";
import {
  Sparkles,
  Send,
  Minus,
  Plus,
  MessageSquare,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Globe,
  MapPin,
  Compass,
  Luggage,
  ArrowUpRight,
  Headset,
  ArrowLeft,
  MessageCircle,
  Plane,
  X,
  CheckCircle2,
  Clock,
  Calendar,
  Building2,
  Backpack
} from "lucide-react";

const STORAGE_KEY = "viewtrip_ai_chat_sessions";

// Replace with "/images/viewtrip-chat-bg.jpg" if you save a local copy in /public/images
const CHAT_BG_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1800&q=80";

const DEFAULT_WELCOME = {
  role: "assistant",
  content:
    "Welcome to ViewTrip AI! ✨\n\nWhere would you love to go next? I can help you discover destinations, explore tour packages, plan an itinerary, and make the most of your travel budget."
};

const SUGGESTIONS = [
  {
    icon: Globe,
    title: "Explore destinations",
    prompt: "Suggest exciting destinations I can visit from Nigeria."
  },
  {
    icon: Compass,
    title: "Plan a trip",
    prompt: "Help me plan an unforgettable 5-day holiday."
  },
  {
    icon: Luggage,
    title: "Find a tour",
    prompt: "Help me find an interesting tour package."
  },
  {
    icon: MapPin,
    title: "Travel on a budget",
    prompt: "Suggest affordable international holiday destinations."
  }
];

const QUICK_CHIPS = [
  {
    icon: Calendar,
    label: "Cheaper dates",
    prompt: "Can you find cheaper travel dates for this trip?"
  },
  {
    icon: Building2,
    label: "Recommended hotels",
    prompt: "Recommend good hotels for this itinerary."
  },
  {
    icon: Backpack,
    label: "Packing checklist",
    prompt: "Give me a quick packing checklist for this trip."
  }
];

const formatRelativeTime = (isoString) => {
  if (!isoString) return "Just now";
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "1d ago";
  return `${diffDays}d ago`;
};

const createNewSession = () => ({
  id: Date.now().toString(),
  title: "New Trip Plan",
  updatedAt: new Date().toISOString(),
  messages: [DEFAULT_WELCOME]
});

const loadSessions = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (error) {
    console.error("Failed to load chat history:", error);
  }
  return [createNewSession()];
};

function AssistantMarkdown({ content }) {
  return (
    <div
      className="text-[14px] leading-7 text-slate-700
        [&_h1]:text-xl [&_h1]:sm:text-2xl [&_h1]:font-extrabold [&_h1]:text-[#0a2142] [&_h1]:mb-3
        [&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-bold [&_h2]:text-[#0a2142] [&_h2]:mt-6 [&_h2]:mb-2.5
        [&_h3]:text-[15px] [&_h3]:font-bold [&_h3]:text-[#0a2142] [&_h3]:mt-4 [&_h3]:mb-2
        [&_p]:mb-3 [&_p:last-child]:mb-0 [&_p]:leading-7
        [&_strong]:font-bold [&_strong]:text-[#0a2142]
        [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ul]:mb-3
        [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_ol]:mb-3
        [&_li]:pl-1
        [&_hr]:my-4 [&_hr]:border-slate-200/70
        [&_blockquote]:border-l-4 [&_blockquote]:border-[#1668f3] [&_blockquote]:bg-blue-50/60 [&_blockquote]:rounded-r-lg [&_blockquote]:py-2 [&_blockquote]:px-3.5 [&_blockquote]:text-slate-600 [&_blockquote]:my-3
        [&_table]:w-full [&_table]:text-left [&_table]:border-collapse [&_table]:my-3 [&_table]:text-xs [&_table]:sm:text-sm
        [&_th]:bg-slate-100/90 [&_th]:font-bold [&_th]:text-[#0a2142] [&_th]:px-3 [&_th]:py-2 [&_th]:border-b [&_th]:border-slate-200
        [&_td]:px-3 [&_td]:py-2 [&_td]:border-b [&_td]:border-slate-100"
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}

function SidebarContent({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onCloseMobile
}) {
  return (
    <div className="relative flex flex-col h-full bg-gradient-to-b from-[#04142b] via-[#071e42] to-[#041226] text-white overflow-hidden">
      {/* Mobile close button */}
      {onCloseMobile && (
        <button
          type="button"
          onClick={onCloseMobile}
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-lg text-blue-200/80 hover:bg-white/10 hover:text-white transition sm:hidden"
          aria-label="Close sidebar"
        >
          <X size={18} />
        </button>
      )}

      {/* Brand header */}
      <div className="relative z-10 px-5 pt-7 pb-5">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-1">
            <svg
              viewBox="0 0 120 44"
              className="w-24 h-9 text-[#1e7bff]"
              fill="none"
            >
              <path
                d="M14 38 C 34 10, 62 10, 88 18"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
            <Plane
              size={24}
              className="absolute -top-0.5 right-1 text-[#1e7bff] rotate-12 fill-[#1e7bff]"
            />
          </div>
          <h2 className="font-extrabold text-[26px] leading-none tracking-tight text-white">
            ViewTrip
          </h2>
          <p className="text-[11px] text-blue-200/80 mt-1.5 font-medium tracking-wide">
            AI Travel Assistant
          </p>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 bg-[#1668f3] hover:bg-[#1b74ff] active:scale-[0.99] text-white font-semibold text-sm px-4 py-3 rounded-xl shadow-lg shadow-blue-950/50 transition"
        >
          <Plus size={18} />
          Start a new trip
        </button>
      </div>

      {/* Conversation list */}
      <div className="relative z-10 px-5 pt-1 pb-2.5">
        <p className="text-[10px] font-bold uppercase tracking-[1.8px] text-blue-200/60">
          Your conversations
        </p>
      </div>

      <div className="relative z-10 flex-1 overflow-y-auto px-3 pb-4 space-y-1.5">
        {sessions.map((session) => {
          const isActive = session.id === activeSessionId;
          return (
            <div
              key={session.id}
              onClick={() => onSelectSession(session.id)}
              className={`group flex items-center justify-between gap-2 px-3 py-3 rounded-xl cursor-pointer transition ${
                isActive
                  ? "bg-[#154ba8]/90 text-white shadow-md shadow-blue-950/40 border border-blue-400/25"
                  : "text-slate-200 hover:bg-white/10 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
                    isActive
                      ? "bg-white/15 text-white"
                      : "bg-white/5 text-blue-200/70 group-hover:bg-white/10"
                  }`}
                >
                  <MessageSquare size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold truncate">
                    {session.title}
                  </p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      isActive ? "text-blue-100/80" : "text-slate-400"
                    }`}
                  >
                    {formatRelativeTime(session.updatedAt)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(event) => onDeleteSession(event, session.id)}
                className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-blue-200/70 hover:text-red-300 p-1 rounded-md transition"
                title="Delete conversation"
                aria-label="Delete conversation"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Globe / Airplane / Skyline Silhouette */}
      <div className="pointer-events-none select-none relative z-0 h-32 -mt-6 overflow-hidden">
        <svg
          viewBox="0 0 280 140"
          className="w-full h-full opacity-40"
          fill="none"
        >
          <circle
            cx="140"
            cy="155"
            r="105"
            fill="url(#viewtripGlobeGrad)"
            stroke="#4c8dff"
            strokeOpacity="0.3"
          />
          <ellipse
            cx="140"
            cy="155"
            rx="105"
            ry="34"
            stroke="#60a5fa"
            strokeOpacity="0.22"
          />
          <ellipse
            cx="140"
            cy="155"
            rx="45"
            ry="105"
            stroke="#60a5fa"
            strokeOpacity="0.2"
          />
          <path
            d="M128 140 L137 78 L140 52 L143 78 L152 140 M132 108 H148 M135 92 H145"
            stroke="#93c5fd"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M58 140 V112 H76 V140 M84 140 V102 H96 V140 M176 140 V106 H194 V140 M202 140 V118 H222 V140"
            fill="#0f2f66"
            opacity="0.85"
          />
          <g transform="translate(80, 26) rotate(-18)">
            <path
              d="M0 6 L16 6 L22 2 L24 3 L19 7 L24 11 L22 12 L16 8 L0 8 Z"
              fill="#93c5fd"
              opacity="0.75"
            />
          </g>
          <defs>
            <radialGradient id="viewtripGlobeGrad" cx="50%" cy="20%" r="80%">
              <stop offset="0%" stopColor="#1e63d6" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#051329" stopOpacity="0.1" />
            </radialGradient>
          </defs>
        </svg>
      </div>

      {/* Footer */}
      <div className="relative z-10 px-5 py-4 border-t border-white/10 bg-[#041124]/60">
        <div className="flex items-center gap-2 text-blue-100/80">
          <Sparkles size={15} className="text-amber-400" />
          <span className="text-xs font-medium">Powered by ViewTrip AI</span>
        </div>
      </div>
    </div>
  );
}

export default function FloatingTravelAssistant() {
  const [sessions, setSessions] = useState(loadSessions);
  const [activeSessionId, setActiveSessionId] = useState(
    () => sessions[0]?.id
  );

  const [isOpen, setIsOpen] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [supportMode, setSupportMode] = useState(false);
  const [supportConversation, setSupportConversation] = useState(null);
  const [supportMessages, setSupportMessages] = useState([]);
  const [supportInput, setSupportInput] = useState("");
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [supportNotice, setSupportNotice] = useState("");

  const [position, setPosition] = useState({ x: 0, y: 0 });

  const dragRef = useRef(null);
  const hasDraggedRef = useRef(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const activeSession =
    sessions.find((session) => session.id === activeSessionId) || sessions[0];

  const messages = activeSession?.messages || [DEFAULT_WELCOME];

  // Persist sessions
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch (error) {
      console.error("Failed to save chat history:", error);
    }
  }, [sessions]);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end"
      });
    }
  }, [messages, loading, isOpen]);

  // Auto-focus composer
  useEffect(() => {
    if (isOpen && !supportMode) {
      const timer = setTimeout(() => inputRef.current?.focus(), 350);
      return () => clearTimeout(timer);
    }
  }, [isOpen, supportMode]);

  // Auto-resize textarea
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  // Lock body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const refreshSupportConversation = useCallback(async () => {
    if (!supportConversation?._id) return;
    try {
      const response = await fetch(
        `${API_URL}/api/support/conversations/${supportConversation._id}`,
        { credentials: "include" }
      );
      const data = await response.json();
      if (response.ok && data.success) {
        setSupportConversation(data.conversation);
        setSupportMessages(data.conversation.messages || []);
      }
    } catch (error) {
      console.error("Support refresh error:", error);
    }
  }, [supportConversation?._id]);

  // Poll for support replies
  useEffect(() => {
    if (!supportMode || !supportConversation?._id) return;
    const interval = setInterval(() => {
      refreshSupportConversation();
    }, 5000);
    return () => clearInterval(interval);
  }, [supportMode, supportConversation?._id, refreshSupportConversation]);

  const handleNewChat = () => {
    const newSession = createNewSession();
    setSessions((previous) => [newSession, ...previous]);
    setActiveSessionId(newSession.id);
    setInput("");
    setMobileSidebarOpen(false);
  };

  const handleSelectSession = (sessionId) => {
    setActiveSessionId(sessionId);
    setInput("");
    setMobileSidebarOpen(false);
  };

  const handleDeleteSession = (event, id) => {
    event.stopPropagation();
    const filtered = sessions.filter((session) => session.id !== id);
    if (filtered.length === 0) {
      const freshSession = createNewSession();
      setSessions([freshSession]);
      setActiveSessionId(freshSession.id);
      return;
    }
    setSessions(filtered);
    if (id === activeSessionId) {
      setActiveSessionId(filtered[0].id);
    }
  };

  const updateSessionMessages = (
    sessionId,
    newMessages,
    firstUserPrompt = null
  ) => {
    setSessions((previous) =>
      previous.map((session) => {
        if (session.id !== sessionId) return session;
        const updateTitle = firstUserPrompt && session.title === "New Trip Plan";
        return {
          ...session,
          title: updateTitle
            ? firstUserPrompt.slice(0, 32) +
              (firstUserPrompt.length > 32 ? "..." : "")
            : session.title,
          updatedAt: new Date().toISOString(),
          messages: newMessages
        };
      })
    );
  };

  const startHumanSupport = async () => {
    setSupportLoading(true);
    setSupportError("");
    setSupportNotice("");
    try {
      const response = await fetch(`${API_URL}/api/support/conversations`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "I'd like to speak with a ViewTrip support agent."
        })
      });
      const data = await response.json();
      if (response.status === 401) {
        setSupportNotice(
          "Please log in to your ViewTrip account to use in-app human support."
        );
        setSupportMode(true);
        return;
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to start support chat.");
      }
      setSupportConversation(data.conversation);
      setSupportMessages(data.conversation.messages || []);
      setSupportMode(true);
    } catch (error) {
      setSupportError(error.message || "Unable to connect to support.");
      setSupportMode(true);
    } finally {
      setSupportLoading(false);
    }
  };

  const sendSupportMessage = async (event) => {
    event.preventDefault();
    const message = supportInput.trim();
    if (!message || !supportConversation?._id || supportLoading) return;
    setSupportLoading(true);
    setSupportError("");
    try {
      const response = await fetch(
        `${API_URL}/api/support/conversations/${supportConversation._id}/messages`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message })
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send your message.");
      }
      setSupportConversation(data.conversation);
      setSupportMessages(data.conversation.messages || []);
      setSupportInput("");
    } catch (error) {
      setSupportError(error.message || "Message could not be sent.");
    } finally {
      setSupportLoading(false);
    }
  };

  // Dragging handlers
  const startDrag = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    hasDraggedRef.current = false;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      x: position.x,
      y: position.y
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event) => {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      hasDraggedRef.current = true;
    }
    if (!hasDraggedRef.current) return;

    const maxX = Math.max(0, window.innerWidth - 90);
    const maxY = Math.max(0, window.innerHeight - 90);

    setPosition({
      x: Math.min(maxX, Math.max(-window.innerWidth + 90, dragRef.current.x + dx)),
      y: Math.min(maxY, Math.max(-window.innerHeight + 90, dragRef.current.y + dy))
    });
  };

  const stopDrag = () => {
    dragRef.current = null;
  };

  const handleLauncherClick = () => {
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false;
      return;
    }
    setIsOpen(true);
  };

  // Send message to backend
  const sendMessage = async (customMessage = null) => {
    const message = (customMessage || input).trim();
    if (!message || loading || !activeSession) return;

    const currentSessionId = activeSession.id;
    const updatedMessages = [...messages, { role: "user", content: message }];

    updateSessionMessages(currentSessionId, updatedMessages, message);
    setInput("");
    setLoading(true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    try {
      const history = messages
        .filter(
          (item) =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string" &&
            item.content.trim()
        )
        .slice(-8)
        .map((item) => ({ role: item.role, content: item.content }));

      const latestFlightMessage = [...messages]
        .reverse()
        .find(
          (item) =>
            item.role === "assistant" && item.flightResults && item.flightSearch
        );

      const latestHotelMessage = [...messages]
        .reverse()
        .find((item) => item.role === "assistant" && item.hotelResults);

      const travelContext = {
        flight: latestFlightMessage
          ? {
              search: latestFlightMessage.flightSearch,
              results: latestFlightMessage.flightResults
            }
          : null,
        hotel: latestHotelMessage
          ? {
              search: latestHotelMessage.hotelSearch || null,
              results: latestHotelMessage.hotelResults
            }
          : null
      };

      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message,
          history,
          sessionId: currentSessionId,
          travelContext
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "ViewTrip AI request failed.");
      }

      const replyContent = data.answer || data.reply || data.response;
      if (!replyContent) {
        throw new Error("The AI returned an empty response.");
      }

      updateSessionMessages(currentSessionId, [
        ...updatedMessages,
        {
          role: "assistant",
          content: replyContent,
          flightResults: data.flightResults || null,
          flightSearch: data.flightSearch || null,
          hotelResults: data.hotelResults || null,
          hotelSearch: data.hotelSearch || null
        }
      ]);
    } catch (error) {
      console.error("ViewTrip AI error:", error);
      const errorMessage =
        error.name === "AbortError"
          ? "ViewTrip AI took too long to respond. Please try again."
          : error.message || "Sorry, I'm having trouble connecting right now.";

      updateSessionMessages(currentSessionId, [
        ...updatedMessages,
        { role: "assistant", content: errorMessage }
      ]);
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  const handleComposerKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[99999] flex overflow-hidden bg-[#061428]"
          >
            {/* DESKTOP SIDEBAR */}
            <AnimatePresence initial={false}>
              {showSidebar && (
                <motion.aside
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 276, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="hidden sm:block shrink-0 overflow-hidden border-r border-white/10"
                >
                  <div className="w-[276px] h-full">
                    <SidebarContent
                      sessions={sessions}
                      activeSessionId={activeSessionId}
                      onSelectSession={handleSelectSession}
                      onNewChat={handleNewChat}
                      onDeleteSession={handleDeleteSession}
                    />
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>

            {/* MOBILE SIDEBAR DRAWER */}
            <AnimatePresence>
              {mobileSidebarOpen && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setMobileSidebarOpen(false)}
                    className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm sm:hidden"
                  />
                  <motion.aside
                    initial={{ x: -290 }}
                    animate={{ x: 0 }}
                    exit={{ x: -290 }}
                    transition={{ type: "spring", damping: 28, stiffness: 280 }}
                    className="fixed inset-y-0 left-0 z-[120] w-[280px] max-w-[85vw] sm:hidden shadow-2xl"
                  >
                    <SidebarContent
                      sessions={sessions}
                      activeSessionId={activeSessionId}
                      onSelectSession={handleSelectSession}
                      onNewChat={handleNewChat}
                      onDeleteSession={handleDeleteSession}
                      onCloseMobile={() => setMobileSidebarOpen(false)}
                    />
                  </motion.aside>
                </>
              )}
            </AnimatePresence>

            {/* MAIN WORKSPACE WITH TROPICAL COASTAL BACKDROP */}
            <div className="relative flex-1 min-w-0 flex flex-col overflow-hidden bg-slate-100">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-center scale-105"
                style={{
                  backgroundImage: `url("${CHAT_BG_IMAGE}")`
                }}
              />
              {/* Light frosted veil — balanced so the ocean & palms stay visible */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/50 via-sky-50/25 to-white/60 backdrop-blur-[2px]"
              />

              {/* TOP NAVIGATION */}
              <header className="relative z-10 h-[72px] shrink-0 bg-white/85 backdrop-blur-md border-b border-white/70 shadow-sm flex items-center justify-between px-3.5 sm:px-7">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  {/* Mobile drawer toggle */}
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(true)}
                    className="sm:hidden p-2.5 rounded-xl hover:bg-slate-900/5 text-slate-700 transition"
                    title="Open conversation history"
                    aria-label="Open conversation history"
                  >
                    <PanelLeftOpen size={20} />
                  </button>

                  {/* Desktop sidebar toggle */}
                  <button
                    type="button"
                    onClick={() => setShowSidebar((previous) => !previous)}
                    className="hidden sm:flex p-2.5 rounded-xl hover:bg-slate-900/5 text-slate-600 transition"
                    title="Toggle conversation history"
                    aria-label="Toggle conversation history"
                  >
                    {showSidebar ? (
                      <PanelLeftClose size={20} />
                    ) : (
                      <PanelLeftOpen size={20} />
                    )}
                  </button>

                  <div className="min-w-0">
                    <h1 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                      ViewTrip AI
                    </h1>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <p className="text-[11px] text-slate-600 font-medium truncate">
                        Active · Personal Travel Companion
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/90 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white shadow-sm transition"
                  >
                    <Plus size={16} />
                    New chat
                  </button>

                  <button
                    type="button"
                    onClick={startHumanSupport}
                    disabled={supportLoading}
                    className="flex items-center gap-2 px-3 sm:px-3.5 py-2 bg-[#1668f3] hover:bg-[#1559d6] text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-60"
                  >
                    <Headset size={16} />
                    <span className="hidden sm:inline">Talk to a Human</span>
                    <span className="sm:hidden">Support</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-300" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="p-2 rounded-xl bg-white/85 hover:bg-white border border-slate-200/80 text-slate-700 transition"
                    title="Minimize assistant"
                    aria-label="Minimize assistant"
                  >
                    <Minus size={19} />
                  </button>
                </div>
              </header>

              {/* CHAT CONTENT */}
              <main className="relative z-10 flex-1 overflow-y-auto px-3.5 sm:px-8 py-6">
                <div className="max-w-4xl mx-auto">
                  {messages.length === 1 && (
                    <div className="mb-8 pt-2 sm:pt-8">
                      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-white text-[#1559d6] text-xs font-semibold shadow-sm mb-5">
                        <Sparkles size={14} />
                        YOUR NEXT ADVENTURE STARTS HERE
                      </div>

                      <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0a2142] leading-tight mb-3">
                        Where do you want
                        <br className="hidden sm:block" /> to go{" "}
                        <span className="text-[#1668f3]">next?</span>
                      </h2>

                      <p className="text-slate-700 font-medium text-sm sm:text-base max-w-xl leading-relaxed bg-white/65 backdrop-blur-md rounded-xl px-3.5 py-2.5 inline-block border border-white/60">
                        Tell us what you're dreaming of. Discover destinations,
                        explore tours and create a trip that fits your budget.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7">
                        {SUGGESTIONS.map((suggestion) => {
                          const Icon = suggestion.icon;
                          return (
                            <button
                              key={suggestion.title}
                              type="button"
                              onClick={() => sendMessage(suggestion.prompt)}
                              disabled={loading}
                              className="group h-full flex flex-col justify-between text-left bg-white/88 hover:bg-white backdrop-blur-md border border-white hover:border-blue-300 shadow-sm hover:shadow-md rounded-2xl p-4 transition disabled:opacity-50"
                            >
                              <div className="flex items-center justify-between mb-3.5 w-full">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1668f3] flex items-center justify-center group-hover:bg-[#1668f3] group-hover:text-white transition">
                                  <Icon size={19} />
                                </div>
                                <ArrowUpRight
                                  size={18}
                                  className="text-slate-400 group-hover:text-[#1668f3] transition"
                                />
                              </div>

                              <div>
                                <h3 className="font-bold text-sm text-slate-900">
                                  {suggestion.title}
                                </h3>
                                <p className="text-xs text-slate-600 mt-1">
                                  {suggestion.prompt}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* MESSAGES */}
                  <div className="space-y-6">
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex gap-3 ${
                          msg.role === "user" ? "justify-end" : "justify-start"
                        }`}
                      >
                        {msg.role === "assistant" && (
                          <div className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-md border border-white shadow-sm text-[#1668f3] flex items-center justify-center shrink-0">
                            <Sparkles size={17} />
                          </div>
                        )}

                        <div
                          className={`max-w-[92%] sm:max-w-[84%] px-4 sm:px-5 py-3.5 sm:py-4 rounded-2xl ${
                            msg.role === "user"
                              ? "bg-[#1668f3] text-white rounded-br-md shadow-md shadow-blue-950/20 text-sm leading-7"
                              : "bg-white/90 backdrop-blur-md text-slate-700 rounded-bl-md border border-white shadow-sm w-full"
                          }`}
                        >
                          {msg.role === "assistant" ? (
                            <>
                              <AssistantMarkdown content={msg.content} />

                              {msg.flightResults && (
                                <div className="mt-5 p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-sm space-y-4">
                                  <div className="flex items-center justify-between gap-3">
                                    <h3 className="font-bold text-base text-[#0a2142] flex items-center gap-2">
                                      <Plane size={16} className="text-[#1668f3]" />
                                      Available Flights
                                    </h3>

                                    <span className="text-xs font-semibold bg-blue-50 text-[#1559d6] px-3 py-1 rounded-full shrink-0">
                                      {msg.flightResults.totalOffers ??
                                        msg.flightResults.offers?.length ??
                                        0}{" "}
                                      options
                                    </span>
                                  </div>

                                  {Array.isArray(msg.flightResults.offers) &&
                                  msg.flightResults.offers.length > 0 ? (
                                    msg.flightSearch ? (
                                      <FlightCardList
                                        flightList={msg.flightResults.offers}
                                        adults={msg.flightSearch.adults}
                                        passengerCount={
                                          msg.flightSearch.passengerCount
                                        }
                                        travelClass={msg.flightSearch.travelClass}
                                        origin={msg.flightSearch.origin}
                                        destination={msg.flightSearch.destination}
                                        date={msg.flightSearch.date}
                                        returnDate={msg.flightSearch.returnDate}
                                        tripType={msg.flightSearch.tripType}
                                      />
                                    ) : (
                                      <p className="text-sm text-amber-800 bg-amber-50 rounded-xl p-4">
                                        Flight offers were returned, but the
                                        search details were missing. Please
                                        repeat the search before selecting a
                                        flight.
                                      </p>
                                    )
                                  ) : (
                                    <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-4">
                                      No individual flight offers were included
                                      in this response.
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="whitespace-pre-wrap break-words">
                              {msg.content}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {loading && (
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-white/95 text-[#1668f3] border border-white shadow-sm flex items-center justify-center">
                          <Sparkles size={17} />
                        </div>
                        <div className="bg-white/90 backdrop-blur-md border border-white shadow-sm rounded-2xl px-5 py-3.5 flex items-center gap-2">
                          <span className="w-2 h-2 bg-[#1668f3] rounded-full animate-bounce" />
                          <span className="w-2 h-2 bg-[#1668f3] rounded-full animate-bounce [animation-delay:150ms]" />
                          <span className="w-2 h-2 bg-[#1668f3] rounded-full animate-bounce [animation-delay:300ms]" />
                          <span className="text-xs text-slate-600 font-medium ml-2">
                            Planning your next adventure...
                          </span>
                        </div>
                      </div>
                    )}

                    <div ref={bottomRef} />
                  </div>
                </div>
              </main>

              {/* QUICK CHIPS + COMPOSER */}
              <footer className="relative z-10 shrink-0 bg-white/82 backdrop-blur-md border-t border-white/75 px-3.5 sm:px-8 pt-3 pb-4">
                <div className="max-w-4xl mx-auto">
                  {messages.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      {QUICK_CHIPS.map((chip) => {
                        const ChipIcon = chip.icon;
                        return (
                          <button
                            key={chip.label}
                            type="button"
                            disabled={loading}
                            onClick={() => sendMessage(chip.prompt)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-white/95 hover:bg-white border border-slate-200/80 text-slate-700 hover:text-[#1668f3] shadow-sm transition disabled:opacity-50"
                          >
                            <ChipIcon size={13} className="text-[#1668f3]" />
                            {chip.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={startHumanSupport}
                        disabled={supportLoading}
                        className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-white/95 hover:bg-white border border-slate-200/80 text-slate-700 hover:text-[#1668f3] shadow-sm transition disabled:opacity-50"
                      >
                        <Headset size={13} className="text-emerald-600" />
                        Talk to an agent
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      sendMessage();
                    }}
                    className="flex items-end gap-2 bg-white border border-slate-200/90 focus-within:border-[#1668f3] focus-within:ring-4 focus-within:ring-blue-100 rounded-2xl p-1.5 shadow-sm transition"
                  >
                    <textarea
                      ref={inputRef}
                      rows={1}
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder="Ask anything about your next trip..."
                      className="flex-1 min-w-0 max-h-32 resize-none bg-transparent px-3.5 py-2.5 text-sm outline-none text-slate-800 placeholder:text-slate-400 leading-5"
                      disabled={loading}
                    />

                    <button
                      type="submit"
                      disabled={!input.trim() || loading}
                      className="w-10 h-10 shrink-0 rounded-xl bg-[#1668f3] hover:bg-[#1559d6] disabled:opacity-40 text-white flex items-center justify-center transition shadow-sm"
                      aria-label="Send message"
                    >
                      <Send size={17} />
                    </button>
                  </form>

                  <p className="text-[10px] text-slate-500 text-center mt-2.5">
                    ViewTrip AI can make mistakes. Please verify important travel
                    details before booking.
                  </p>
                </div>
              </footer>
            </div>

            {/* HUMAN SUPPORT OVERLAY */}
            <AnimatePresence>
              {supportMode && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 z-[130] bg-slate-50 flex flex-col"
                >
                  <header className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-8 py-4 shadow-sm">
                    <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => setSupportMode(false)}
                          className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 transition"
                          aria-label="Back to AI assistant"
                        >
                          <ArrowLeft size={21} />
                        </button>

                        <div className="w-10 h-10 rounded-xl bg-[#1668f3] text-white flex items-center justify-center shrink-0">
                          <Headset size={20} />
                        </div>

                        <div className="min-w-0">
                          <h2 className="font-bold text-slate-900 truncate">
                            ViewTrip Human Support
                          </h2>
                          <p className="text-xs text-slate-500 truncate">
                            Speak with our support team
                          </p>
                        </div>
                      </div>

                      <a
                        href="https://wa.me/2349134490422"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition shrink-0"
                      >
                        <MessageCircle size={17} />
                        <span className="hidden sm:inline">WhatsApp</span>
                      </a>
                    </div>
                  </header>

                  <main className="flex-1 overflow-y-auto px-4 py-6">
                    <div className="max-w-3xl mx-auto">
                      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6">
                        <p className="text-sm text-blue-900 font-medium">
                          Human agents respond during business hours. ViewTrip AI
                          remains available 24/7.
                        </p>
                      </div>

                      {supportNotice && (
                        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5">
                          <p className="text-sm font-semibold text-amber-900">
                            {supportNotice}
                          </p>
                          <p className="text-xs text-amber-800 mt-1.5">
                            Sign in to your ViewTrip customer account, then
                            return here to start an in-app support conversation.
                          </p>
                        </div>
                      )}

                      {supportError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 mb-5 text-sm">
                          {supportError}
                        </div>
                      )}

                      {!supportNotice && supportConversation && (
                        <>
                          <div className="flex justify-center mb-5">
                            {supportConversation.status === "pending" && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-amber-50 border border-amber-200 text-amber-800 rounded-full px-4 py-1.5">
                                <Clock size={13} />
                                Waiting for a support agent
                              </span>
                            )}
                            {supportConversation.status === "active" && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-full px-4 py-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                Support conversation active
                              </span>
                            )}
                            {supportConversation.status === "resolved" && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-100 border border-slate-200 text-slate-600 rounded-full px-4 py-1.5">
                                <CheckCircle2 size={13} />
                                This conversation has been resolved
                              </span>
                            )}
                          </div>

                          <div className="space-y-4">
                            {supportMessages.map((message, index) => {
                              const isCustomer =
                                message.senderRole === "customer";
                              return (
                                <div
                                  key={message._id || index}
                                  className={`flex ${
                                    isCustomer ? "justify-end" : "justify-start"
                                  }`}
                                >
                                  <div
                                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                                      isCustomer
                                        ? "bg-[#1668f3] text-white rounded-br-md"
                                        : "bg-white border border-slate-200 text-slate-800 rounded-bl-md"
                                    }`}
                                  >
                                    <p className="text-xs font-semibold mb-1 opacity-75">
                                      {isCustomer
                                        ? "You"
                                        : message.senderName ||
                                          "ViewTrip Support"}
                                    </p>
                                    <p className="text-sm whitespace-pre-wrap break-words leading-6">
                                      {message.content}
                                    </p>
                                    {message.createdAt && (
                                      <p className="text-[10px] mt-2 opacity-60">
                                        {new Date(
                                          message.createdAt
                                        ).toLocaleString()}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {supportConversation.status === "resolved" && (
                            <div className="text-center mt-8">
                              <p className="text-sm text-slate-600 mb-4">
                                This support request is closed. You can start a
                                new request if you need more help.
                              </p>
                              <button
                                type="button"
                                onClick={startHumanSupport}
                                disabled={supportLoading}
                                className="bg-[#1668f3] hover:bg-[#1559d6] text-white px-5 py-3 rounded-xl text-sm font-semibold shadow-sm disabled:opacity-60 transition"
                              >
                                Start a New Support Request
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {!supportConversation &&
                        !supportNotice &&
                        supportLoading && (
                          <p className="text-center text-sm text-slate-500 py-8">
                            Connecting you to ViewTrip Support...
                          </p>
                        )}
                    </div>
                  </main>

                  {supportConversation?.status !== "resolved" &&
                    supportConversation && (
                      <footer className="shrink-0 bg-white border-t border-slate-200 px-4 py-4">
                        <form
                          onSubmit={sendSupportMessage}
                          className="max-w-3xl mx-auto flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={supportInput}
                            onChange={(event) =>
                              setSupportInput(event.target.value)
                            }
                            placeholder="Type your message to support..."
                            maxLength={2000}
                            className="flex-1 min-w-0 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:border-[#1668f3] focus:ring-4 focus:ring-blue-50 transition"
                            disabled={supportLoading}
                          />
                          <button
                            type="submit"
                            disabled={supportLoading || !supportInput.trim()}
                            className="bg-[#1668f3] hover:bg-[#1559d6] text-white p-3 rounded-xl shadow-sm disabled:opacity-50 transition"
                            aria-label="Send support message"
                          >
                            <Send size={19} />
                          </button>
                        </form>
                      </footer>
                    )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FLOATING LAUNCHER */}
      {!isOpen && (
        <motion.button
          type="button"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.94 }}
          onClick={handleLauncherClick}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          className="fixed bottom-6 right-6 z-[99998] w-[66px] h-[66px] rounded-full bg-gradient-to-br from-[#1668f3] via-[#1354c4] to-[#071e42] text-white shadow-2xl shadow-blue-950/35 flex items-center justify-center cursor-grab active:cursor-grabbing select-none border-[3px] border-white"
          style={{
            x: position.x,
            y: position.y,
            touchAction: "none"
          }}
          aria-label="Open ViewTrip AI"
        >
          <Sparkles size={29} />
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-[3px] border-white" />
        </motion.button>
      )}
    </>
  );
}