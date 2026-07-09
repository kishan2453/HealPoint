const normalizeIndianPhone = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return phone.startsWith("+") ? phone : `+${digits}`;
};

export const sendSms = async ({ to, body }) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  const recipient = normalizeIndianPhone(to);

  if (!accountSid || !authToken || !from || !recipient || !body) {
    console.log("SMS skipped: Twilio config or recipient missing");
    return { skipped: true };
  }

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        From: from,
        To: recipient,
        Body: body,
      }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || "SMS send failed");
  }

  return data;
};

export const notifyPaymentSms = async ({ patient, doctor, appointment, phone }) => {
  try {
    const displayId = appointment?.appointmentId || appointment?.displayAppointmentId || appointment?._id;
    const receiptNo = `RCPT-${String(displayId || "").slice(-8).toUpperCase()}`;
    const message = `Anand Hospital: Payment received Rs ${appointment?.amount} for Dr. ${doctor?.name || "Doctor"} appointment on ${appointment?.slotDate} at ${appointment?.slotTime}. Receipt: ${receiptNo}.`;
    return await sendSms({
      to: phone || patient?.phone,
      body: message,
    });
  } catch (error) {
    console.log("Payment SMS failed:", error.message);
    return { error: error.message };
  }
};
