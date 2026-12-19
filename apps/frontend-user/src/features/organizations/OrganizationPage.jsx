import { PageSkeleton, LoadingRegion } from '@/shared/ui/LoadingState';
import { useUiCopy } from "@/shared/i18n/useUiCopy";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  ChevronRight,
  Home,
  Plus,
} from "lucide-react";
import { CrudDialog, ErrorState, FormField, Pagination, SearchInput, toast } from "@/shared/ui";
import { useCollectionPage } from '@/shared/hooks/useCollectionPage';
import { UsersRound, UserPlus, Link2, ArrowUpRight } from 'lucide-react';
import { useOrganizations } from "./hooks/useOrganizations";
import OrganizationCard from "./components/OrganizationCard";
import AcceptTeamInvitation from "./components/AcceptTeamInvitation";

import "./OrganizationPage.css";
import './OrganizationExperience.css';

export default function OrganizationPage() {
  const uiCopy = useUiCopy();
  const {
    organizations,
    loading,
    error,
    creating,
    loadOrganizations,
    createOrganization,
  } = useOrganizations();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [createError, setCreateError] = useState("");
  const [query,setQuery] = useState('');
  const filtered = organizations.filter(organization => String(organization.name || '').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const collection = useCollectionPage(filtered,query);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setCreateError(uiCopy("សូមបញ្ចូលឈ្មោះក្រុមការងារ", "Enter a workspace / team name"));
      return;
    }

    const newOrg = await createOrganization(name.trim());
    if (newOrg) {

      toast.success(uiCopy("បានបង្កើតកន្លែងធ្វើការជោគជ័យ", "Workspace created"));
      return true;
    }
    return false;
  };

  return (
    <div role="main" className="dash-main k-org-page">
      <div className="k-org-container">
        {/* Breadcrumb */}
        <nav className="k-org-breadcrumb" aria-label={uiCopy("ទីតាំងទំព័រ", "Breadcrumb")}>
          <Link to="/app/events" className="k-org-breadcrumb-link">
            <Home size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{uiCopy("កម្មវិធីរបស់ខ្ញុំ", "My events")}</span>
          </Link>
          <ChevronRight size={15} strokeWidth={1.75} className="k-org-breadcrumb-sep" aria-hidden="true" />
          <span className="k-org-breadcrumb-active">{uiCopy("ក្រុមការងារ និងកន្លែងធ្វើការ", "Teams & workspaces")}</span>
        </nav>

        {/* Header Banner */}
        <header className="k-org-header-banner">
          <div className="k-org-header-info">
            <h1 className="k-org-header-title">
              {uiCopy("ក្រុមការងារ", "Teams")} <span className="gold-text">{uiCopy("និងកន្លែងធ្វើការ", "& Workspaces")}</span>
              {organizations.length > 0 && (
                <span className="k-org-count-badge">{organizations.length} {uiCopy("កន្លែងធ្វើការ", "Workspace")}</span>
              )}
            </h1>

          </div>

          <div className="k-org-header-actions">
            <button
              type="button"
              className="k-org-btn-create"
              onClick={() => setCreateModalOpen(true)}
            >
              <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{uiCopy("បង្កើតកន្លែងធ្វើការថ្មី", "Create workspace")}</span>
            </button>
          </div>
        </header>

        {loading && organizations.length > 0 && <LoadingRegion />}
        <div className="organization-workspaces-layout"><div className="organization-workspaces-main">
        {/* Content Section */}
        {error ? (
          <ErrorState message={error} onRetry={loadOrganizations} />
        ) : loading && !organizations.length ? (
        <PageSkeleton layout="list" />
      ) : organizations.length === 0 ? (
        <section className="organization-launch"><UsersRound size={40} strokeWidth={1.2} aria-hidden="true" /><h2>{uiCopy('រៀបចំកម្មវិធី ជាមួយក្រុមរបស់អ្នក។', 'Plan the occasion together.')}</h2><p>{uiCopy('បង្កើតកន្លែងធ្វើការសម្រាប់អ្នករៀបចំ អ្នករចនា និងបុគ្គលិកទទួលភ្ញៀវ។', 'Create a shared workspace for your planners, designers and reception team.')}</p><button type="button" onClick={() => setCreateModalOpen(true)}>{uiCopy('បង្កើតកន្លែងធ្វើការ', 'Create workspace')}<ArrowUpRight size={18} aria-hidden="true" /></button><ol className="organization-launch-steps"><li><Briefcase size={18} strokeWidth={1.75} aria-hidden="true" /><span>{uiCopy('បង្កើតកន្លែងធ្វើការ', 'Create a workspace')}</span></li><li><UserPlus size={18} aria-hidden="true" /><span>{uiCopy('អញ្ជើញសមាជិកក្រុម', 'Invite your team')}</span></li><li><Link2 size={18} aria-hidden="true" /><span>{uiCopy('ភ្ជាប់កម្មវិធីរបស់អ្នក', 'Link your events')}</span></li></ol></section>
      ) : (
          <>
          <SearchInput ariaLabel={uiCopy('ស្វែងរកក្រុមការងារ', 'Search workspaces')} value={query} onChange={event => setQuery(event.target.value)} resultCount={filtered.length} />
          <Pagination {...collection.pagination} />
          {!filtered.length && <p role="status">{uiCopy('មិនមានក្រុមការងារត្រូវគ្នាទេ', 'No matching workspaces')}</p>}
          <div className="k-org-grid">
            {collection.visible.map((org) => (
              <OrganizationCard key={org.id} organization={org} />
            ))}
          </div>
          </>
        )}
        </div><aside className="organization-invitation-sidebar"><AcceptTeamInvitation onAccepted={loadOrganizations} /></aside></div>

        {/* Create Modal */}
        {createModalOpen && <CrudDialog
          value={{ name }} saving={creating} error={createError || error}
          onSubmit={handleCreate} onClose={() => { setName(''); setCreateError(''); setCreateModalOpen(false); }}
          onAddAnother={() => { setName(''); return { name: '' }; }}
          title={uiCopy("បង្កើតកន្លែងធ្វើការក្រុមថ្មី", "Create team workspace")}
          subtitle={uiCopy("រៀបចំអ្នករៀបចំការ អ្នករចនា និងបុគ្គលិកកត់ត្រាវត្តមានក្នុងកន្លែងធ្វើការតែមួយ។", "Bring planners, designers and check-in staff into one workspace.")}
          size="md"
        >
          <div className="k-crud-wide">
            <FormField label={uiCopy("ឈ្មោះកន្លែងធ្វើការ ឬក្រុមការងារ", "Workspace / team name")} required error={createError}>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={uiCopy("ឧ. ក្រុមរៀបចំមង្គលការ", "e.g. Royal Wedding Planners")}
                className="k-org-input"
              />
            </FormField>

          </div>
        </CrudDialog>}
      </div>
    </div>
  );
}
