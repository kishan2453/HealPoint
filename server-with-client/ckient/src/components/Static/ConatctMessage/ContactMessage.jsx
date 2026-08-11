import React, { useEffect, useMemo, useState } from "react";
import "./ContactMessage.css";
import LocationMap from "./LocationMap";
import MessageForm from "./MessageForm";
import { Link, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { deleteMyWebMessage, getMyWebMessages } from "../../../redux/actions/authActions";
import toast from "../../../utils/notify";
import ConfirmDialog from "../../common/ConfirmDialog";
import {
  FaEnvelopeOpenText,
  FaHistory,
  FaInbox,
  FaReply,
  FaTimes,
  FaTrash,
} from "react-icons/fa";

const contactCards = [
  {
    title: "Emergency Line",
    value: "1234567890",
    detail: "Immediate support for urgent care needs",
  },
  {
    title: "Working Hours",
    value: "10:00 AM - 10:00 PM",
    detail: "Appointments, reports, and reception desk",
  },
  {
    title: "Email Support",
    value: "support@healpoint.health",
    detail: "Share enquiries and follow-up questions",
  },
];

const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
};

const ContactMessage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, webMessages, loading } = useSelector((state) => state.auth);
  const [showReplies, setShowReplies] = useState(false);
  const [showOldMessages, setShowOldMessages] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const messages = webMessages || [];
  const latestMessage = messages[0];
  const oldMessages = messages.slice(1);

  const replyStats = useMemo(
    () => ({
      total: messages.length,
      replied: messages.filter((message) => message?.adminReply).length,
      pending: messages.filter((message) => !message?.adminReply).length,
    }),
    [messages]
  );

  useEffect(() => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    if (appData?.token) {
      setShowReplies(true);
      dispatch(getMyWebMessages()).catch(() => {});
    }
  }, [dispatch]);

  const handleShowReplies = async () => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");

    if (!appData?.token) {
      toast.error("Please login to view your message replies");
      navigate("/login");
      return;
    }

    setShowReplies(true);
    try {
      await dispatch(getMyWebMessages()).unwrap();
    } catch (error) {
      toast.error(error || "Failed to load replies");
    }
  };

  const handleMessageSent = async () => {
    const appData = JSON.parse(localStorage.getItem("appData") || "null");
    setShowReplies(true);
    setShowOldMessages(false);

    if (appData?.token) {
      try {
        await dispatch(getMyWebMessages()).unwrap();
      } catch (error) {
        toast.error(error || "Message sent, but refresh failed");
      }
    }
  };

  const handleDeleteMessage = async () => {
    if (!deleteTarget?._id) return;

    try {
      await dispatch(deleteMyWebMessage(deleteTarget._id)).unwrap();
      toast.success("Message deleted");
      setDeleteTarget(null);
    } catch (error) {
      toast.error(error || "Failed to delete message");
    }
  };

  const renderMessageCard = (message, isLatest = false) => (
    <article className={`contact-reply-card ${isLatest ? "latest" : ""}`} key={message._id}>
      <div className="contact-reply-card-head">
        <div>
          <span>{isLatest ? "New message" : message.adminReply ? "Replied" : "Waiting for reply"}</span>
          <h3>{message.subject || "General inquiry"}</h3>
          <p>{formatDate(message.createdAt)}</p>
        </div>
        <FaReply />
      </div>
      <button
        className="btn contact-delete-message"
        type="button"
        onClick={() => setDeleteTarget(message)}
        disabled={loading}
      >
        <FaTrash /> Delete Message
      </button>
      <div className="contact-reply-block">
        <strong>Your message</strong>
        <p>{message.message || "No message content"}</p>
      </div>
      <div className={`contact-reply-block admin ${message.adminReply ? "" : "pending"}`}>
        <strong>Admin reply</strong>
        {message.adminReply ? (
          <>
            <small>{formatDate(message.repliedAt)}</small>
            <p>{message.adminReply}</p>
          </>
        ) : (
          <p>Admin has not replied yet. Please check again later.</p>
        )}
      </div>
    </article>
  );

  return (
    <section className="contact-section">
      <div className="contact-shell">
        <header className="contact-hero">
          <span className="contact-eyebrow">Contact HealPoint</span>
          <h1>Connect with verified healthcare support.</h1>
          <p>Book consultations, ask appointment questions, and get routed to the right care desk.</p>
        </header>

        <div className="contact-cards" aria-label="Hospital contact details">
          {contactCards.map((card) => (
            <article className="contact-card" key={card.title}>
              <span>{card.title}</span>
              <strong>{card.value}</strong>
              <p>{card.detail}</p>
            </article>
          ))}
        </div>

        <div className="message-container">
          <div className="map-panel">
            <div>
              <span className="contact-eyebrow">Visit us</span>
              <h2>HealPoint Location</h2>
              <p>Use the map for directions, nearby routes, and arrival planning.</p>
            </div>
            <LocationMap />
          </div>
          <MessageForm onMessageSent={handleMessageSent} />
        </div>

        <section className="contact-replies-panel">
          <div className="contact-replies-head">
            <div>
              <span className="contact-eyebrow"><FaEnvelopeOpenText /> Your replies</span>
              <h2>Contact Message Replies</h2>
              <p>Your latest contact message stays visible here. Older messages are kept separately.</p>
            </div>
            {showReplies && (
              <div className="contact-reply-stats">
                <span>{replyStats.total} Total</span>
                <span>{replyStats.replied} Replied</span>
                <span>{replyStats.pending} Waiting</span>
              </div>
            )}
          </div>

          <div className="contact-replies-actions">
            <button className="btn contact-submit" type="button" onClick={handleShowReplies} disabled={loading}>
              <FaEnvelopeOpenText /> {loading ? "Loading..." : "Show My Replies"}
            </button>
            {showReplies && (
              <button className="btn contact-replies-hide" type="button" onClick={() => setShowReplies(false)}>
                <FaTimes /> Hide
              </button>
            )}
          </div>

          {showReplies && messages.length ? (
            <div className="contact-replies-list">
              {renderMessageCard(latestMessage, true)}
              {oldMessages.length > 0 && (
                <div className="contact-old-messages">
                  <button
                    className="btn contact-old-toggle"
                    type="button"
                    onClick={() => setShowOldMessages((current) => !current)}
                  >
                    <FaHistory /> {showOldMessages ? "Hide Old Messages" : `Show Old Messages (${oldMessages.length})`}
                  </button>
                  {showOldMessages && oldMessages.map((message) => renderMessageCard(message))}
                </div>
              )}
            </div>
          ) : showReplies ? (
            <div className="contact-replies-empty">
              <FaInbox />
              <h3>{loading ? "Loading replies..." : "No contact messages found"}</h3>
              <p>Send a message from this page using your account email or phone, then admin replies will appear here.</p>
              {!user && <Link className="btn contact-submit" to="/login">Login</Link>}
            </div>
          ) : null}
        </section>
      </div>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Contact Message"
        message={`Are you sure you want to delete "${deleteTarget?.subject || "this message"}"?`}
        details="This action cannot be undone and the message reply history will be removed."
        confirmLabel="Delete Message"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMessage}
        loading={loading}
      />
    </section>
  );
};

export default ContactMessage;
