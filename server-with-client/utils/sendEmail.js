import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, body }) => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;

  if (!user || !pass || !host) {
    console.warn("Email not sent: SMTP_HOST, SMTP_USER and SMTP_PASS must be configured.");
    return { delivered: false, reason: "smtp_not_configured" };
  }

  const transporter = nodemailer.createTransport({
    host,
    port: parseInt(port),
    secure: port == 465,
    auth: {
      user,
      pass,
    },
  });

  const info = await transporter.sendMail({
    from: `"HealPoint" <${process.env.SMTP_FROM || user}>`,
    to,
    subject,
    html: body,
  });

  return info;
};
