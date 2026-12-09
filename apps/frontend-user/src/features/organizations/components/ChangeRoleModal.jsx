import { useUiCopy } from '@/shared/i18n/useUiCopy';
import { useState } from 'react';
import { CrudDialog } from '@/shared/ui';
import { ORGANIZATION_ROLES } from '../model/organizationConstants';

export default function ChangeRoleModal(props) {
  return props.member ? <RoleForm key={props.member.id} {...props} /> : null;
}

function RoleForm({ member, onClose, saving, onUpdateRole }) {
  const copy = useUiCopy();
  const [role, setRole] = useState(member.role || 'VIEWER');
  return <CrudDialog editing size="sm" title={copy('ផ្លាស់ប្តូរតួនាទីសមាជិក', 'Change member role')}
    subtitle={`${copy('កែប្រែសិទ្ធិ និងតួនាទីសម្រាប់', 'Edit permissions and role for')} ${member.email || ''}`}
    value={{ role }} saving={saving} onClose={onClose} onSubmit={() => onUpdateRole(member.id, role)}>
    <label className="k-crud-wide">{copy('តួនាទីថ្មី', 'New role')}
      <select required value={role} onChange={event => setRole(event.target.value)}>
        {ORGANIZATION_ROLES.map(item => <option key={item.value} value={item.value}>
          {copy(item.labelKm, item.label)} — {copy(item.descriptionKm, item.description)}
        </option>)}
      </select>
    </label>
  </CrudDialog>;
}
