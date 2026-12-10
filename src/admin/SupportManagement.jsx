
import React, { useCallback, useEffect, useState } from "react";
import API_URL from "../config/api";

const FILTERS = ["all", "pending", "active", "resolved"];

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString();
}

function SupportManagement() {
  const [filter, setFilter] = useState("pending");
  const [conversations, setConversations] = useState([]);
  const [counts, setCounts] = useState({
    pending: 0,
    active: 0,
    resolved: 0,
  });
  const [selectedId, setSelectedId] = useState("");
  const [conversation, setConversation] = useState(null);
  const [reply, setReply] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadConversations = useCallback(async () => {
    try {
      setError("");

      const response = await fetch(
        `${API_URL}/api/support/admin/conversations?status=${filter}`,
        { credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load support conversations.");
      }

      setConversations(data.conversations || []);
      setCounts(data.counts || {
        pending: 0,
        active: 0,
        resolved: 0,
      });

      if (
        selectedId &&
        !(data.conversations || []).some((item) => item._id === selectedId)
      ) {
        setSelectedId("");
        setConversation(null);
      }
    } catch (err) {
      setError(err.message || "Unable to load support inbox.");
    } finally {
      setLoadingList(false);
    }
  }, [filter, selectedId]);

  const loadConversation = useCallback(async (id) => {
    if (!id) return;

    setLoadingConversation(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/support/admin/conversations/${id}`,
        { credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to open this conversation.");
      }

      setConversation(data.conversation);
    } catch (err) {
      setError(err.message || "Unable to load conversation.");
      setConversation(null);
    } finally {
      setLoadingConversation(false);
    }
  }, []);

  useEffect(() => {
    setLoadingList(true);
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId) {
      loadConversation(selectedId);
    } else {
      setConversation(null);
    }
  }, [selectedId, loadConversation]);

  const handleSendReply = async (event) => {
    event.preventDefault();

    const content = reply.trim();
    if (!content || !selectedId || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/support/admin/conversations/${selectedId}/messages`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: content }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send your reply.");
      }

      setReply("");
      await loadConversation(selectedId);
      await loadConversations();
    } catch (err) {
      setError(err.message || "Unable to send reply.");
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (!selectedId) return;

    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/support/admin/conversations/${selectedId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update conversation status.");
      }

      await loadConversation(selectedId);
      await loadConversations();
    } catch (err) {
      setError(err.message || "Unable to update status.");
    }
  };

  const selectedCustomer =
    conversation?.customerId && typeof conversation.customerId === "object"
      ? conversation.customerId
      : conversation?.customerSnapshot || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Support Inbox</h1>
          <p className="text-sm text-gray-500 mt-1">
            Read customer requests and respond from the admin dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setLoadingList(true);
            loadConversations();
            if (selectedId) loadConversation(selectedId);
          }}
          className="px-4 py-2 rounded-lg border bg-white text-gray-700 hover:bg-gray-50"
        >
          Refresh Inbox
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-gray-500">Pending</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {counts.pending || 0}
          </p>
        </div>
        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {counts.active || 0}
          </p>
        </div>
        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-gray-500">Resolved</p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {counts.resolved || 0}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${
              filter === item
                ? "bg-slate-900 text-white"
                : "bg-white border text-gray-600 hover:bg-gray-50"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-5 min-h-[600px]">
        <section className="bg-white border rounded-xl overflow-hidden">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Conversations</h2>
          </div>

          <div className="max-h-[650px] overflow-y-auto divide-y">
            {loadingList ? (
              <p className="p-5 text-sm text-gray-500">Loading conversations...</p>
            ) : conversations.length === 0 ? (
              <p className="p-5 text-sm text-gray-500">
                No conversations in this category.
              </p>
            ) : (
              conversations.map((item) => {
                const customer =
                  item.customerId && typeof item.customerId === "object"
                    ? item.customerId
                    : item.customerSnapshot || {};

                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => setSelectedId(item._id)}
                    className={`w-full text-left p-4 hover:bg-gray-50 transition ${
                      selectedId === item._id ? "bg-blue-50 border-l-4 border-blue-700" : ""
                    }`}
                  >
                    <div className="flex justify-between gap-2">
                      <p className="font-semibold text-gray-900 truncate">
                        {customer.name || "ViewTrip customer"}
                      </p>
                      <span className="text-xs text-gray-400 whitespace-nowrap">
                        {formatDate(item.lastMessageAt)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 truncate mt-1">
                      {item.subject || "Travel support"}
                    </p>
                    <div className="flex justify-between items-center mt-3">
                      <span className="text-xs capitalize text-gray-500">
                        {item.status}
                      </span>
                      {item.unreadForAdmin > 0 && (
                        <span className="bg-blue-700 text-white text-xs rounded-full px-2 py-1">
                          {item.unreadForAdmin} new
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="bg-white border rounded-xl flex flex-col min-h-[600px]">
          {!selectedId ? (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <div>
                <div className="text-4xl mb-3">💬</div>
                <h2 className="font-semibold text-gray-800">
                  Select a conversation
                </h2>
                <p className="text-sm text-gray-500 mt-2">
                  Customer messages will appear here.
                </p>
              </div>
            </div>
          ) : loadingConversation ? (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              Loading conversation...
            </div>
          ) : conversation ? (
            <>
              <div className="p-5 border-b flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {selectedCustomer.name || "ViewTrip customer"}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {selectedCustomer.email || "No email available"}
                  </p>
                  <p className="text-sm text-gray-500">
                    {selectedCustomer.phone || "No phone available"}
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    {conversation.subject || "Travel support"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {conversation.status !== "active" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("active")}
                      className="px-3 py-2 rounded-lg bg-blue-700 text-white text-sm hover:bg-blue-800"
                    >
                      Mark Active
                    </button>
                  )}
                  {conversation.status !== "resolved" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("resolved")}
                      className="px-3 py-2 rounded-lg bg-green-700 text-white text-sm hover:bg-green-800"
                    >
                      Resolve
                    </button>
                  )}
                  {conversation.status === "resolved" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange("active")}
                      className="px-3 py-2 rounded-lg border text-gray-700 text-sm hover:bg-gray-50"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[520px]">
                {(conversation.messages || []).map((message) => {
                  const isAdmin = message.senderRole === "admin";

                  return (
                    <div
                      key={message._id || `${message.createdAt}-${message.content}`}
                      className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          isAdmin
                            ? "bg-blue-700 text-white rounded-br-sm"
                            : message.senderRole === "system"
                            ? "bg-amber-50 text-amber-900 border border-amber-100"
                            : "bg-gray-100 text-gray-800 rounded-bl-sm"
                        }`}
                      >
                        <p className="text-xs font-semibold mb-1 opacity-75">
                          {isAdmin
                            ? message.senderName || "Support agent"
                            : message.senderRole === "system"
                            ? "System"
                            : message.senderName || "Customer"}
                        </p>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                        <p className="text-[10px] opacity-60 mt-2">
                          {formatDate(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendReply} className="p-4 border-t">
                {conversation.status === "resolved" ? (
                  <p className="text-sm text-gray-500">
                    This conversation is resolved. Reopen it to send another reply.
                  </p>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <textarea
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      rows={2}
                      maxLength={2000}
                      placeholder="Write a reply to the customer..."
                      className="flex-1 border rounded-lg p-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={sending || !reply.trim()}
                      className="px-5 py-3 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-50"
                    >
                      {sending ? "Sending..." : "Send Reply"}
                    </button>
                  </div>
                )}
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-gray-500">
              Conversation could not be loaded. Try selecting it again.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default SupportManagement;
