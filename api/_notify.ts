export const webhookUrl = () =>
  process.env.DISCORD_COMMUNITY_WEBHOOK_URL?.trim() || process.env.DISCORD_WEBHOOK_URL?.trim() || "";

/** Cegah teks pengunjung berubah menjadi link atau format di Discord. */
const plain = (text: string) => text.replace(/([\\`*_~|>#[\]()<@])/g, "\\$1").replace(/:\/\//g, ":/\u200b/");

/** Notifikasi ke Discord, opsional. Gagal mengirim tidak membatalkan aksi pengguna. */
export async function notifyDiscord(title: string, description: string, fields: [string, string][]): Promise<void> {
  if (!webhookUrl()) return;
  try {
    await fetch(webhookUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        username: "Joverse Studio Web",
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title,
            description: plain(description),
            color: 0x4d86ff,
            fields: fields.map(([name, value]) => ({ name, value: plain(value) || "-", inline: true })),
          },
        ],
      }),
    });
  } catch {
    // Notifikasi tidak wajib.
  }
}
