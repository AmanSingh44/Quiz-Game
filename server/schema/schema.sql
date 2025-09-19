CREATE TABLE users
(
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    high_score INT DEFAULT 0,
    profile_picture VARCHAR(255) DEFAULT 'https://res.cloudinary.com/dkh0mjlyb/image/upload/v1758081335/placeholder_z9jzjk.jpg',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
