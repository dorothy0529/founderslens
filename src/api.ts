const BASE = 'https://api.butterbase.ai/v1/app_otviqxz7cmqw/fn';

export async function analyzeIdea(formData: {
  description: string;
  target_customer: string;
  industry: string;
  stage: string;
  pitch_deck_url?: string;
}) {
  const res = await fetch(`${BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ idea_id: string; report_id: string; status: string }>;
}

export async function getReport(reportId: string) {
  const res = await fetch(
    `https://api.butterbase.ai/v1/app_otviqxz7cmqw/data/reports?id=eq.${reportId}`
  );
  if (!res.ok) throw new Error(await res.text());
  const rows = await res.json();
  return rows[0] ?? null;
}

export async function getMessages(reportId: string) {
  const res = await fetch(
    `https://api.butterbase.ai/v1/app_otviqxz7cmqw/data/messages?report_id=eq.${reportId}&order=created_at.asc`
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function sendChat(payload: {
  report_id: string;
  idea_id: string;
  message: string;
}) {
  const res = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<{ reply: string; affected_sections: string[] }>;
}

export async function sendTelegram(payload: {
  report_id: string;
  idea_id: string;
  telegram_handle: string;
}) {
  const res = await fetch(`${BASE}/send-telegram`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function uploadPitchDeck(file: File): Promise<string> {
  // Get presigned upload URL from Butterbase storage
  const metaRes = await fetch(
    `https://api.butterbase.ai/v1/app_otviqxz7cmqw/storage/upload-url`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        content_type: 'application/pdf',
        size_bytes: file.size,
      }),
    }
  );
  const { upload_url, object_id } = await metaRes.json();
  await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': 'application/pdf' } });
  return object_id;
}
