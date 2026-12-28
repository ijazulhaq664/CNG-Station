CREATE TABLE users (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','staff')));
CREATE TABLE station (id INT PRIMARY KEY, price NUMERIC(10,2) NOT NULL, is_open BOOLEAN NOT NULL);
INSERT INTO station VALUES (1, 0, true);
CREATE TABLE sales (id SERIAL PRIMARY KEY, nozzle INT CHECK (nozzle BETWEEN 1 AND 4), user_id INT REFERENCES users(id), opening NUMERIC(12,2) CHECK (opening >= 0), closing NUMERIC(12,2) CHECK (closing >= opening), price NUMERIC(10,2), sale_date DATE DEFAULT CURRENT_DATE);
CREATE TABLE expenses (id SERIAL PRIMARY KEY, type TEXT NOT NULL, amount NUMERIC(12,2) CHECK (amount >= 0), expense_date DATE DEFAULT CURRENT_DATE);
CREATE TABLE feedback (id SERIAL PRIMARY KEY, name TEXT NOT NULL, message TEXT NOT NULL, created DATE DEFAULT CURRENT_DATE);
