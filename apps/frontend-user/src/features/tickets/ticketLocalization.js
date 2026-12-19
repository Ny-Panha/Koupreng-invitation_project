// Presentation only. Identity, guest credentials, QR bytes and purchased artwork stay server-owned.
function extractContentCoverUrl(content) {
  if (!content) return null;
  const direct = content.coverUrl || content.invitationCoverUrl || content.coverImageUrl || content.coverImage || null;
  if (direct) return direct;
  if (typeof content.contentJson === 'string' && content.contentJson.trim()) {
    try {
      const parsed = JSON.parse(content.contentJson);
      const nested = parsed?.coverImage || parsed?.heroImage || null;
      if (typeof nested === 'string' && /^(https?:\/\/|\/(?!\/))/.test(nested.trim())) {
        return nested.trim();
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function localizeTicket(ticket, content) {
  if (!ticket || !content) return ticket;
  const eventType = content.eventType || ticket.eventType || 'WEDDING';
  const wedding = ['WEDDING', 'ENGAGEMENT'].includes(eventType);
  const fallbackCoverUrl = extractContentCoverUrl(content);
  return {
    ...ticket,
    eventType,
    title: content.title || ticket.title,
    hostName: wedding ? (content.groomName || content.hostName || ticket.hostName) : (content.hostName || ticket.hostName),
    partnerName: wedding ? (content.brideName || content.partnerName || ticket.partnerName) : (content.partnerName || ticket.partnerName),
    venueName: content.venueName || ticket.venueName,
    languageMode: content.languageMode || ticket.languageMode,
    ...(fallbackCoverUrl ? { fallbackCoverUrl } : {}),
  };
}
