-- Создание базы данных
CREATE DATABASE IF NOT EXISTS vide_gifts CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE vide_gifts;

-- Таблица пользователей
CREATE TABLE users (
    user_id BIGINT PRIMARY KEY,
    username VARCHAR(255),
    gems_balance INT DEFAULT 0,
    admin_level INT DEFAULT 0,
    is_blocked BOOLEAN DEFAULT FALSE,
    block_until DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Таблица NFT предметов
CREATE TABLE nft_items (
    nft_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    rarity ENUM('common', 'rare', 'epic', 'legendary', 'mythical') NOT NULL,
    tg_star_link VARCHAR(500),
    exchange_rate INT NOT NULL
);

-- Таблица кейсов
CREATE TABLE cases (
    case_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    price_gems INT NOT NULL,
    is_visible BOOLEAN DEFAULT FALSE,
    created_by BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Таблица дропов кейсов
CREATE TABLE case_drops (
    case_id INT,
    nft_id INT,
    drop_chance FLOAT NOT NULL,
    PRIMARY KEY (case_id, nft_id),
    FOREIGN KEY (case_id) REFERENCES cases(case_id) ON DELETE CASCADE,
    FOREIGN KEY (nft_id) REFERENCES nft_items(nft_id) ON DELETE CASCADE
);

-- Таблица инвентаря пользователей
CREATE TABLE user_inventory (
    inventory_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    nft_id INT NOT NULL,
    acquired_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_exchanged BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (nft_id) REFERENCES nft_items(nft_id) ON DELETE CASCADE
);

-- Таблица логов админов
CREATE TABLE admin_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id BIGINT NOT NULL,
    action VARCHAR(255) NOT NULL,
    target_user_id BIGINT,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Таблица тикетов поддержки
CREATE TABLE support_tickets (
    ticket_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    message TEXT NOT NULL,
    status ENUM('open', 'answered', 'closed') DEFAULT 'open',
    admin_id BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Таблица заявок givemedia
CREATE TABLE givemedia_requests (
    request_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    target_user_id BIGINT NOT NULL,
    promo_code VARCHAR(255) NOT NULL,
    media_link VARCHAR(500) NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    boost_expires DATETIME,
    initial_gems INT DEFAULT 0,
    admin_id BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Начальные данные NFT
INSERT INTO nft_items (name, image_url, rarity, exchange_rate) VALUES
('Обычный стикер', 'https://via.placeholder.com/150/95a5a6/FFFFFF?text=Common', 'common', 10),
('Редкая эмодзи', 'https://via.placeholder.com/150/3498db/FFFFFF?text=Rare', 'rare', 50),
('Эпическая гифка', 'https://via.placeholder.com/150/9b59b6/FFFFFF?text=Epic', 'epic', 200),
('Легендарный стикерпак', 'https://via.placeholder.com/150/f39c12/FFFFFF?text=Legendary', 'legendary', 1000),
('Мифический реактив', 'https://via.placeholder.com/150/e74c3c/FFFFFF?text=Mythical', 'mythical', 5000);

-- Начальные данные кейсов
INSERT INTO cases (name, image_url, price_gems, is_visible, created_by) VALUES
('Стартовый кейс', 'https://via.placeholder.com/300/667eea/FFFFFF?text=Starter+Case', 100, TRUE, 7693177416),
('Премиум кейс', 'https://via.placeholder.com/300/764ba2/FFFFFF?text=Premium+Case', 500, TRUE, 7693177416),
('Легендарный кейс', 'https://via.placeholder.com/300/f39c12/FFFFFF?text=Legendary+Case', 2000, TRUE, 7693177416);

-- Начальные данные дропов
INSERT INTO case_drops (case_id, nft_id, drop_chance) VALUES
(1, 1, 0.7), (1, 2, 0.25), (1, 3, 0.05),
(2, 2, 0.6), (2, 3, 0.3), (2, 4, 0.1),
(3, 3, 0.5), (3, 4, 0.35), (3, 5, 0.15);

-- Главный админ
INSERT INTO users (user_id, username, gems_balance, admin_level) 
VALUES (7693177416, 'main_admin', 0, 8);