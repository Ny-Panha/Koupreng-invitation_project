CREATE TABLE IF NOT EXISTS music_tracks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    track_code VARCHAR(120) NOT NULL,
    title VARCHAR(200) NOT NULL,
    title_en VARCHAR(200) NULL,
    artist VARCHAR(200) NULL,
    description VARCHAR(300) NULL,
    duration VARCHAR(20) NULL,
    cover_class VARCHAR(32) NOT NULL DEFAULT 'cover-1',
    file_url VARCHAR(1000) NOT NULL,
    source_url VARCHAR(1000) NULL,
    storage_key VARCHAR(1000) NOT NULL,
    storage_provider VARCHAR(40) NOT NULL,
    mime_type VARCHAR(100) NOT NULL DEFAULT 'audio/mpeg',
    file_size BIGINT NOT NULL DEFAULT 0,
    sort_order INT NOT NULL DEFAULT 100,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    CONSTRAINT uk_music_tracks_code UNIQUE (track_code),
    INDEX idx_music_tracks_sort_created (sort_order, created_at)
);

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'waiting-day', 'ថ្ងៃដែលរង់ចាំ', 'Waiting Day', 'VannDa', 'បទភ្លេងគំរូសម្រាប់ធៀបការខ្មែរ', '4:48', 'cover-1', '/music/wedding-waiting-day.mp3', NULL, 'wedding-waiting-day.mp3', 'static', 'audio/mpeg', 2704609, 5, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'waiting-day');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'rien-chob', 'រៀនចប់ (Love''s Certificate)', 'Rien Chob (Love''s Certificate)', 'All3rgy & Chan Sreykhouch', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '3:47', 'cover-3', '/music/rien-chob-all3rgy-chan-sreykhouch.mp3', NULL, 'rien-chob-all3rgy-chan-sreykhouch.mp3', 'static', 'audio/mpeg', 3802628, 10, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'rien-chob');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'soriya-eta-civil', 'សូរិយា (អេតាស៊ីវិល)', 'Soriya (Eta Civil)', 'All3rgy & Jenna Norodom', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '6:41', 'cover-2', '/music/soriya-all3rgy-jenna-norodom.mp3', NULL, 'soriya-all3rgy-jenna-norodom.mp3', 'static', 'audio/mpeg', 6515972, 11, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'soriya-eta-civil');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'all3rgy-2000s', '2000s', '2000s', 'All3rgy ft. Songha & Khat Sokhim', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '3:58', 'cover-4', '/music/2000s-all3rgy-songha-khat-sokhim.mp3', NULL, '2000s-all3rgy-songha-khat-sokhim.mp3', 'static', 'audio/mpeg', 3772244, 12, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'all3rgy-2000s');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'phchoab-nisai', 'ភ្ជាប់និស្ស័យ (NISAI)', 'Phchoab Nisai (NISAI)', 'OLICA ft. KZ (Long & Chan)', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '4:25', 'cover-1', '/music/phchoab-nisai-olica-kz.mp3', NULL, 'phchoab-nisai-olica-kz.mp3', 'static', 'audio/mpeg', 4362380, 13, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'phchoab-nisai');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'stay-with-me', 'Stay With Me', 'Stay With Me', 'Thol Sophiti', 'បទមនោសញ្ចេតនាស្នេហា', '3:58', 'cover-3', '/music/stay-with-me-thol-sophiti.mp3', NULL, 'stay-with-me-thol-sophiti.mp3', 'static', 'audio/mpeg', 4073996, 14, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'stay-with-me');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'koun-kromom-bong', 'កូនក្រមុំបងគ្រាន់តែជាមនុស្សស្រីធម្មតា', 'Koun Kromom Bong', 'នី រតនា (Ny Ratana)', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '4:49', 'cover-2', '/music/koun-kromom-bong-ny-ratana.mp3', NULL, 'koun-kromom-bong-ny-ratana.mp3', 'static', 'audio/mpeg', 4599092, 15, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'koun-kromom-bong');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'kou-krong-chen', 'គូគ្រង', 'Kou Krong', 'CHEN', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '6:40', 'cover-4', '/music/kou-krong-chen.mp3', NULL, 'kou-krong-chen.mp3', 'static', 'audio/mpeg', 6192764, 16, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'kou-krong-chen');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'thngai-dael-pouk-yeung-rong-cham', 'ថ្ងៃដែលពួកយើងរង់ចាំ', 'Thngai Dael Pouk Yeung Rong Cham', 'ថុល សុភិទិ (Thol Sophiti)', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '3:05', 'cover-1', '/music/thngai-dael-pouk-yeung-rong-cham-thol-sophiti.mp3', NULL, 'thngai-dael-pouk-yeung-rong-cham-thol-sophiti.mp3', 'static', 'audio/mpeg', 2869868, 17, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'thngai-dael-pouk-yeung-rong-cham');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'apsara-ler-dei', 'អប្សរលើដី', 'Apsara Ler Dei', 'Thol Sophiti', 'បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ', '4:51', 'cover-3', '/music/apsara-ler-dei-thol-sophiti.mp3', NULL, 'apsara-ler-dei-thol-sophiti.mp3', 'static', 'audio/mpeg', 4902764, 18, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'apsara-ler-dei');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'nisai', 'Nisai — និស្ស័យ', 'Nisai', 'Nisai', 'Royal Garden Cinematic soundtrack', '4:06', 'cover-2', '/music/Nisai-និស្ស័យ.mp3', NULL, 'Nisai-និស្ស័យ.mp3', 'static', 'audio/mpeg', 3949021, 30, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'nisai');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'noly-wedding', 'Noly Record - Wedding Song', 'Noly Record - Wedding Song', 'Noly Record', 'Wedding song', '3:34', 'cover-2', '/music/Noly%20Record%20-%20wedding-Song.mp3', NULL, 'Noly Record - wedding-Song.mp3', 'static', 'audio/mpeg', 3418413, 31, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'noly-wedding');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'chiwawa-pure-love', 'ស្នេហ៍បរិសុទ្ធ — Seng & Cho', 'Pure Love — Seng & Cho', 'CHIWAWA · Seng & Cho', 'Royal Botanical Heritage soundtrack', '3:58', 'cover-3', '/music/CHIWAWA_%E1%9E%9F%E1%9F%92%E1%9E%93%E1%9F%81%E1%9E%A0%E1%9F%8D%E1%9E%94%E1%9E%9A%E1%9E%B7%E1%9E%9F%E1%9E%BB%E1%9E%91%E1%9F%92%E1%9E%92_Seng_&_Cho.mp3', NULL, 'CHIWAWA_ស្នេហ៍បរិសុទ្ធ_Seng_&_Cho.mp3', 'static', 'audio/mpeg', 2853557, 32, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'chiwawa-pure-love');

INSERT INTO music_tracks (track_code, title, title_en, artist, description, duration, cover_class, file_url, source_url, storage_key, storage_provider, mime_type, file_size, sort_order, created_at, updated_at)
SELECT 'palace-sneha-thomada', 'ស្នេហ៍ធម្មតា', 'Sneha Thomada', 'Koupreng', 'Pink Palace Editorial soundtrack', '4:52', 'cover-1', '/music/%E1%9E%9F%E1%9F%92%E1%9E%93%E1%9F%81%E1%9E%A0%E1%9F%8D%E1%9E%92%E1%9E%98%E1%9F%92%E1%9E%98%E1%9E%8F%E1%9E%B6_.mp3', NULL, 'ស្នេហ៍ធម្មតា_.mp3', 'static', 'audio/mpeg', 4674184, 33, NOW(6), NOW(6)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks WHERE track_code = 'palace-sneha-thomada');
