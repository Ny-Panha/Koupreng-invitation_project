ALTER TABLE templates
    ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE templates
SET is_featured = TRUE
WHERE LOWER(code) IN (
    'royal-garden-cinematic',
    'silk-heritage',
    'khmer-celestial',
    'emerald-canva-luxe-wedding',
    'creative-botanical-heritage'
);

CREATE INDEX idx_templates_status_featured_sort
    ON templates (status, is_featured, sort_order, created_at);
