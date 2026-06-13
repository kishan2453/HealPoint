import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, body }) => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;

  if (!user || !pass || !host) {
    console.log("Email skipped: SMTP config missing");
    console.log("Mock Email Sent ->", { to, subject, body });
    return { skipped: true };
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
    from: `"Anand Hospital" <${user}>`,
    to,
    subject,
    html: body,
  });

  return info;
};
