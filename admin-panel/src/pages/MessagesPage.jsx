import React, { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout/Layout";
import { useDispatch, useSelector } from "react-redux";
import toast from "../utils/notify";
import {
  deleteMessage,
  getAllMessages,
  replyMessage,
  updateMessageReadStatus,
} from "../redux/actions/messageActions";
import { FaEnvelopeOpenText, FaPaperPlane, FaSearch, FaTimes, FaTrash } from "react-icons/fa";
import { matchesSearchText } from "../utils/searchUtils";
import ConfirmDialog from "../components/common/ConfirmDialog";

const messageStatusLabels = {
  all: "All Messages",
  unread: "Unread",
  read: "Read",
};

const needsAttentionTerms = ["urgent", "emergency", "help", "issue", "problem", "cancel", "refund"];

const isTodayValue = (value) => {
  if (!value) return false;

  const today = new Date();
  const parsedDate = new Date(value);

  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toDateString() === today.toDateString();
};

const isAttentionMessage = (message) => {
  const text = [
    message?.subject,
    message?.message,
    message?.name,
    message?.email,
    message?.phone,
    message?.contact,
  ]
    .join(" ")
    .toLowerCase();

  return needsAttentionTerms.some((term) => text.includes(term));
};

const MessagesPage = () => {
  const dispatch = useDispatch();
  const { messages } = useSelector((state) => state.messages);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [smartFilter, setSmartFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replySaving, setReplySaving] = useState(false);

  const applySearch = (event) => {
    event?.preventDefault();
    setSearch((value) => value.trim());
  };

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setSmartFilter("all");
  };

  useEffect(() => {
    dispatch(getAllMessages({ search, status }));
  }, [dispatch, search, status]);

  const filteredMessages = useMemo(() => {
    return (messages || []).filter((message) => {
      const matchesSearch = matchesSearchText(
        [
          message?._id,
          message?.name,
          message?.email,
          message?.phone,
          message?.contact,
          message?.subject,
          message?.message,
          message?.adminReply,
          message?.createdAt,
        ],
        search
      );
      const matchesStatus =
        status === "all" ||
        (status === "read" && message?.isRead) ||
        (status === "unread" && !message?.isRead);
      const matchesSmartFilter =
        smartFilter === "all" ||
        (smartFilter === "attention" && isAttentionMessage(message)) ||
        (smartFilter === "today" && isTodayValue(message?.createdAt));

      return matchesSearch && matchesStatus && matchesSmartFilter;
    });
  }, [messages, search, smartFilter, status]);

  const unreadCount = useMemo(
    () => (messages || []).filter((message) => !message?.isRead).length,
    [messages]
  );
  const smartMessageCounts = useMemo(() => {
    const list = messages || [];

    return {
      unread: list.filter((message) => !message?.isRead).length,
      attention: list.filter(isAttentionMessage).length,
      today: list.filter((message) => isTodayValue(message?.createdAt)).length,
    };
  }, [messages]);
  const hasActiveFilters = Boolean(search.trim()) || status !== "all" || smartFilter !== "all";

  const applySmartFilter = (nextFilter, nextStatus = "all") => {
    setSmartFilter(nextFilter);
    setStatus(nextStatus);
  };

  useEffect(() => {
    if (!selected) return;

    const updatedSelected = filteredMessages.find(
      (message) => message._id === selected._id
    );

    setSelected(updatedSelected || null);
  }, [filteredMessages, selected]);

  useEffect(() => {
    setReplyText(selected?.adminReply || "");
  }, [selected?._id, selected?.adminReply]);

  const markRead = async (message, isRead) => {
    try {
      await dispatch(updateMessageReadStatus({ id: message._id, isRead })).unwrap();
      dispatch(getAllMessages({ search, status }));
    } catch (error) {
      toast.error(error);
    }
  };

  const removeMessage = async () => {
    if (!deleteTarget?._id) return;

    try {
      await dispatch(deleteMessage(deleteTarget._id)).unwrap();
      toast.success("Message deleted");
      dispatch(getAllMessages({ search, status }));
      if (selected?._id === deleteTarget._id) {
        setSelected(null);
      }
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error);
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();
    const trimmedReply = replyText.trim();

    if (!selected?._id) return;
    if (!trimmedReply) {
      toast.error("Please write a reply");
      return;
    }

    try {
      setReplySaving(true);
      const response = await dispatch(replyMessage({ id: selected._id, adminReply: trimmedReply })).unwrap();
      toast.success("Reply saved");
      setSelected(response.webMessage);
      dispatch(getAllMessages({ search, status }));
    } catch (error) {
      toast.error(error);
    } finally {
      setReplySaving(false);
    }
  };

  return (
    <Layout>
      <section className="page-intro">
        <div>
          <span className="eyebrow">Contact center</span>
          <h2>Messages</h2>
          <p>Review contact form submissions, mark read/unread, search, and delete resolved messages.</p>
        </div>
        <div className="message-quick-stats">
          <span>{(messages || []).length} Total</span>
          <span>{unreadCount} Unread</span>
        </div>
      </section>

      <form className="filters-row page-search-row" onSubmit={applySearch}>
        <div className="admin-search grow">
          <FaSearch />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, subject, message"
          />
        </div>
        {hasActiveFilters && (
          <button className="btn btn-light" type="button" onClick={clearFilters}>
            <FaTimes /> Clear
          </button>
        )}
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
        </select>
      </form>
      <div className="search-summary-row">
        <span>{filteredMessages.length} of {(messages || []).length} messages</span>
        <span>{messageStatusLabels[status]}</span>
        {smartFilter !== "all" && <span>Smart: {smartFilter}</span>}
        {search.trim() && <span>Search: {search.trim()}</span>}
      </div>
      <div className="smart-filter-row" aria-label="Smart message filters">
        <button
          className={status === "unread" && smartFilter === "all" ? "active" : ""}
          type="button"
          onClick={() => applySmartFilter("all", "unread")}
        >
          Unread <span>{smartMessageCounts.unread}</span>
        </button>
        <button
          className={smartFilter === "attention" ? "active" : ""}
          type="button"
          onClick={() => applySmartFilter("attention")}
        >
          Needs Attention <span>{smartMessageCounts.attention}</span>
        </button>
        <button
          className={smartFilter === "today" ? "active" : ""}
          type="button"
          onClick={() => applySmartFilter("today")}
        >
          Today <span>{smartMessageCounts.today}</span>
        </button>
      </div>

      <div className="message-grid">
        <div className="panel-card">
          <div className="activity-list">
            {filteredMessages.map((message) => (
              <button
                className={`message-list-item ${message.isRead ? "" : "unread"}`}
                key={message._id}
                onClick={() => {
                  setSelected(message);
                  if (!message.isRead) markRead(message, true);
                }}
              >
                <span><FaEnvelopeOpenText /></span>
                <div>
                  <div className="message-list-heading">
                    <strong>{message.subject || "General inquiry"}</strong>
                    <small>{message.adminReply ? "Replied" : message.isRead ? "Read" : "Unread"}</small>
                  </div>
                  <p>{message.name || "Unknown"} - {message.email || message.phone || message.contact || "No contact"}</p>
                  <em>{message.message || "No message content"}</em>
                </div>
              </button>
            ))}
            {!filteredMessages.length && <div className="empty-state">No messages found.</div>}
          </div>
        </div>

        <div className="panel-card">
          {selected ? (
            <div className="message-detail">
              <div className="panel-heading">
                <h3>{selected.subject || "General inquiry"}</h3>
                <span>{selected.adminReply ? "Replied" : selected.isRead ? "Read" : "Unread"}</span>
              </div>
              <p><strong>Name:</strong> {selected.name}</p>
              <p><strong>Email:</strong> {selected.email || "NA"}</p>
              <p><strong>Phone:</strong> {selected.phone || "NA"}</p>
              <p><strong>Date:</strong> {new Date(selected.createdAt).toLocaleString()}</p>
              <p className="message-copy">{selected.message}</p>
              {selected.adminReply && (
                <div className="message-reply-preview">
                  <div>
                    <strong>Admin Reply</strong>
                    <small>
                      {selected.repliedAt
                        ? new Date(selected.repliedAt).toLocaleString()
                        : "Saved reply"}
                    </small>
                  </div>
                  <p>{selected.adminReply}</p>
                </div>
              )}
              <form className="message-reply-form" onSubmit={sendReply}>
                <label htmlFor="admin-reply">Reply from admin</label>
                <textarea
                  id="admin-reply"
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder="Write reply for this patient message"
                  rows={5}
                />
                <button className="btn btn-primary" type="submit" disabled={replySaving}>
                  <FaPaperPlane /> {replySaving ? "Saving..." : selected.adminReply ? "Update Reply" : "Send Reply"}
                </button>
              </form>
              <div className="table-actions">
                <button className="btn btn-light" onClick={() => markRead(selected, !selected.isRead)}>
                  Mark {selected.isRead ? "Unread" : "Read"}
                </button>
                <button className="btn btn-danger" onClick={() => setDeleteTarget(selected)}>
                  <FaTrash /> Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="empty-state">Select a message to view details.</div>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Message"
        message={`Are you sure you want to delete the message from ${deleteTarget?.name || "this patient"}?`}
        details="This action cannot be undone and the contact conversation will be removed."
        confirmLabel="Delete Message"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeMessage}
      />
    </Layout>
  );
};

export default MessagesPage;
