import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { Crown } from "lucide-react";
import { PencilLine, Trash2, User } from "lucide-react";
import { Pagination, ResponsiveTable, SearchInput, StatusBadge } from "@/shared/ui";
import { useState } from 'react';
import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import RoleBadge from "./RoleBadge";

function formatMemberDate(value, locale) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(locale);
}

export default function MemberTable({
  members = [],
  ownerUserId,
  onEditRole,
  onRemove,
  isOwner,
}) {
  const uiCopy = useUiCopy();
  const locale = uiCopy("km-KH", "en-US");
  const [query,setQuery] = useState('');
  const filtered = members.filter(member => `${member.email || ''} ${member.role || ''} ${member.status || ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const collection = useCollectionPage(filtered,query);
  return (
    <>
    <SearchInput ariaLabel={uiCopy('ស្វែងរកសមាជិក', 'Search members')} value={query} onChange={event => setQuery(event.target.value)} resultCount={filtered.length} />
    <Pagination {...collection.pagination} />
    <ResponsiveTable ariaLabel={uiCopy("តារាងសមាជិកក្រុម", "Organization members table")}>
      <thead>
        <tr>
          <th>{uiCopy("សមាជិក", "Member")}</th>
          <th>{uiCopy("តួនាទី", "Role")}</th>
          <th>{uiCopy("ស្ថានភាព", "Status")}</th>
          <th>{uiCopy("កាលបរិច្ឆេទចូលរួម", "Joined date")}</th>
          {isOwner && <th>{uiCopy("សកម្មភាព", "Actions")}</th>}
        </tr>
      </thead>
      <tbody>
        {collection.visible.map((member) => {
          const isMemberOwner =
            member.role === "OWNER" ||
            (member.userId && String(member.userId) === String(ownerUserId));
          const normalizedStatus = (member.status || "ACTIVE").toUpperCase();
          const inviteExpiresAtMs = member.inviteExpiresAt ? new Date(member.inviteExpiresAt).getTime() : Number.NaN;
          const isInviteExpired =
            normalizedStatus === "EXPIRED" ||
            ((normalizedStatus === "INVITED" || normalizedStatus === "PENDING") &&
              !Number.isNaN(inviteExpiresAtMs) &&
              inviteExpiresAtMs <= Date.now());
          const displayStatus = isInviteExpired ? "EXPIRED" : normalizedStatus;
          const isPendingInvite =
            (normalizedStatus === "INVITED" || normalizedStatus === "PENDING") && !isInviteExpired;

          return (
            <tr key={member.id}>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div className="k-org-member-avatar">
                    <User size={16} strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <strong className="k-org-member-email">{member.email}</strong>
                    {isMemberOwner && (
                      <span className="k-org-owner-tag">
                        <Crown size={12} aria-hidden="true" />
                        <span>{uiCopy("ម្ចាស់", "Owner")}</span>
                      </span>
                    )}
                  </div>
                </div>
              </td>
              <td>
                <RoleBadge role={member.role} />
              </td>
              <td>
                <StatusBadge status={displayStatus} />
                {!isMemberOwner && isPendingInvite && (
                  <p className="k-org-invite-status-note">
                    {uiCopy("កំពុងរង់ចាំសមាជិកទទួលយកកូដអញ្ជើញ។", "Waiting for invitee to accept invitation code.")}
                  </p>
                )}
                {!isMemberOwner && (normalizedStatus === "REVOKED" || isInviteExpired) && (
                  <p className="k-org-invite-status-note">
                    {uiCopy("ការអញ្ជើញនេះមិនមានសុពលភាពទៀតទេ។ សូមបង្កើតកូដថ្មីប្រសិនបើត្រូវការ។", "This invitation is no longer valid. Issue a new code if access is still needed.")}
                  </p>
                )}
                {!isMemberOwner && normalizedStatus === "ACTIVE" && !member.inviteAcceptedAt && (
                  <p className="k-org-invite-status-note">
                    {uiCopy("សិទ្ធិកម្មវិធីត្រូវការការអញ្ជើញថ្មី និងការទទួលយក។", "Event access needs a new accepted invitation.")}
                  </p>
                )}
              </td>
              <td className="k-org-member-date">
                {member.joinedAt
                  ? formatMemberDate(member.joinedAt, locale)
                  : member.invitedAt
                  ? `${uiCopy("បានអញ្ជើញ", "Invited")} ${formatMemberDate(member.invitedAt, locale)}`
                  : "—"}
              </td>
              {isOwner && (
                <td>
                  {!isMemberOwner ? (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="k-org-action-btn edit"
                        onClick={() => onEditRole(member)}
                        title={uiCopy("ប្តូរតួនាទី", "Change role")}
                        aria-label={uiCopy("ប្តូរតួនាទី", "Change role")}
                      >
                        <PencilLine size={15} strokeWidth={1.75} aria-hidden="true" />
                        <span>{uiCopy("ប្តូរតួនាទី", "Change role")}</span>
                      </button>
                      <button
                        type="button"
                        className="k-org-action-btn danger"
                        onClick={() => onRemove(member)}
                        title={uiCopy("ដកសមាជិកចេញ", "Remove member")}
                        aria-label={uiCopy("ដកសមាជិកចេញ", "Remove member")}
                      >
                        <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <span className="k-org-owner-protected">
                      {uiCopy("មិនអាចដកម្ចាស់ចេញ", "Owner protected")}
                    </span>
                  )}
                </td>
              )}
            </tr>
          );
        })}
        {!filtered.length && <tr><td colSpan={isOwner ? 5 : 4}>{uiCopy('មិនមានសមាជិកត្រូវគ្នាទេ', 'No matching members')}</td></tr>}
      </tbody>
    </ResponsiveTable>
    </>
  );
}
