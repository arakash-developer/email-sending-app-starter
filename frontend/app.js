
const API_BASE = "http://160.25.7.194:5001/";

async function sendEmail() {
  const toEmail = document.getElementById("toEmail").value.trim();
  const toName = document.getElementById("toName").value.trim();
  const fromEmail = document.getElementById("fromEmail").value.trim();
  const fromName = document.getElementById("fromName").value.trim();
  const subject = document.getElementById("subject").value.trim();
  const html = document.getElementById("html").value;
  const text = document.getElementById("text").value;
  const fileInput = document.getElementById("attach");

  const payload = {
    to: [{ email: toEmail, ...(toName ? { name: toName } : {}) }],
    subject, html, text
  };

  if (fromEmail) payload.from = { email: fromEmail, ...(fromName ? { name: fromName } : {}) };

  // Add single attachment as base64 if provided
  if (fileInput.files && fileInput.files.length > 0) {
    const file = fileInput.files[0];
    const base64 = await fileToBase64(file);
    payload.attachments = [{
      filename: file.name,
      contentBase64: base64.split(",")[1],
      contentType: file.type || "application/octet-stream"
    }];
  }

  const res = await fetch(`${API_BASE}/api/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const out = await res.json();
  document.getElementById("result").textContent = JSON.stringify(out, null, 2);
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
