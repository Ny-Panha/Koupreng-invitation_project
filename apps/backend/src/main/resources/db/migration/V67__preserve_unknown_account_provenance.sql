-- V66 provided a compatibility default before account creation paths recorded provenance.
-- Rows with that default cannot be reliably distinguished from recorded registrations.
UPDATE users SET account_source = 'LEGACY_UNKNOWN' WHERE account_source = 'SELF_REGISTERED';
ALTER TABLE users ALTER COLUMN account_source SET DEFAULT 'LEGACY_UNKNOWN';
