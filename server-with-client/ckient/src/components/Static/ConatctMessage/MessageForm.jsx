import React, { useEffect, useState } from "react";
import { toast } from "../../../utils/notify";
import { useDispatch, useSelector } from "react-redux";
import { sendWebMessage } from "../../../redux/actions/authActions";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const MessageForm = ({ onMessageSent }) => {
  const { user } = useSelector((state) => state.auth);
  const [formData, setFormData] = useState(() => ({
    ...initialForm,
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  }));
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    setFormData((current) => ({
      ...current,
      name: current.name || user?.name || "",
      email: current.email || user?.email || "",
      phone: current.phone || user?.phone || "",
    }));
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleMessage = async (e) => {
    e.preventDefault();
    const { name, email, phone, subject, message } = formData;

    if (!name.trim() || (!email.trim() && !phone.trim()) || !message.trim()) {
      return toast.error("Please provide name, email or phone, and message");
    }

    try {
      setLoading(true);
      await dispatch(
        sendWebMessage({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
        })
      ).unwrap();
      toast.success("Message sent successfully. Admin replies will appear on this Contact page.");
      setFormData(initialForm);
      await onMessageSent?.();
    } catch (err) {
      toast.error(err || "Failed to send message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="mform" onSubmit={handleMessage}>
      <span className="contact-eyebrow">Send message</span>
      <h2>How can we help?</h2>
      <p>Share your details and our reception team will route your enquiry.</p>

      <div className="form-grid">
        <label>
          Full name
          <input
            type="text"
            name="name"
            placeholder="Enter your name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
          />
        </label>
      </div>

      <div className="form-grid">
        <label>
          Phone number
          <input
            type="tel"
            name="phone"
            placeholder="Enter your phone"
            value={formData.phone}
            onChange={handleChange}
          />
        </label>
        <label>
          Subject
          <input
            type="text"
            name="subject"
            placeholder="Appointment, report, billing..."
            value={formData.subject}
            onChange={handleChange}
          />
        </label>
      </div>

      <label>
        Message
        <textarea
          name="message"
          rows={5}
          placeholder="Write your message"
          value={formData.message}
          onChange={handleChange}
          required
        />
      </label>

      <button className="btn contact-submit" type="submit" disabled={loading}>
        {loading ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
};

export default MessageForm;
