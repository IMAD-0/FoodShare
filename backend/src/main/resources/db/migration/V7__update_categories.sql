-- ============================================================================
-- V7: Update Categories (Emoji & French)
-- ============================================================================

-- This CASCADE will delete all data in the 'categories' table, and because
-- 'surplus' references categories, it will delete all surplus, reservations,
-- and reports as well. This effectively clears out the test data as requested!
TRUNCATE TABLE categories CASCADE;

-- Insert the new categories (using the description field to store the English equivalent for backend reference if needed)
INSERT INTO categories (name, icon, description) VALUES
    ('Fruits & Légumes',        '🥬', 'Fruits & Vegetables'),
    ('Plats Préparés',          '🍽️', 'Prepared Meals'),
    ('Boulangerie & Pain',      '🍞', 'Bakery & Bread'),
    ('Produits Laitiers & Œufs','🥛', 'Dairy & Eggs'),
    ('Conserves & Emballés',    '🥫', 'Canned & Packaged'),
    ('Boissons',                '🧃', 'Beverages'),
    ('Snacks & Desserts',       '🍪', 'Snacks & Desserts'),
    ('Surgelés',                '🧊', 'Frozen Food');
