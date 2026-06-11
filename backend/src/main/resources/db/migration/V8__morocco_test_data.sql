-- ============================================================================
-- V8: Morocco Test Data (Rabat & Casablanca)
-- Generates rich combinations of Surplus, Reservations, Reports, and Notifications
-- for the existing users (Ahmed, demo, Admin, Ayoub, Imad).
-- ============================================================================

DO $$ 
DECLARE
  -- User IDs from your existing DB
  ahmed_id BIGINT := 1;
  demo_id BIGINT := 2;
  admin_id BIGINT := 3;
  ayoub_id BIGINT := 4;
  imad_id BIGINT := 5;

  -- Category IDs (dynamically fetched because V7 regenerated them)
  c_fruits BIGINT;
  c_plats BIGINT;
  c_pain BIGINT;
  c_lait BIGINT;
  c_conserves BIGINT;
  c_boissons BIGINT;
  c_snacks BIGINT;
  c_surgeles BIGINT;

  -- Inserted Surplus IDs
  s1 BIGINT; s2 BIGINT; s3 BIGINT; s4 BIGINT; s5 BIGINT;
  s6 BIGINT; s7 BIGINT; s8 BIGINT; s9 BIGINT; s10 BIGINT;
  s11 BIGINT; s12 BIGINT;
  
  -- Time tracking
  now TIMESTAMP := CURRENT_TIMESTAMP;
BEGIN
  -- 1. Fetch category IDs safely
  SELECT id INTO c_fruits FROM categories WHERE name = 'Fruits & Légumes';
  SELECT id INTO c_plats FROM categories WHERE name = 'Plats Préparés';
  SELECT id INTO c_pain FROM categories WHERE name = 'Boulangerie & Pain';
  SELECT id INTO c_lait FROM categories WHERE name = 'Produits Laitiers & Œufs';
  SELECT id INTO c_conserves FROM categories WHERE name = 'Conserves & Emballés';
  SELECT id INTO c_boissons FROM categories WHERE name = 'Boissons';
  SELECT id INTO c_snacks FROM categories WHERE name = 'Snacks & Desserts';
  SELECT id INTO c_surgeles FROM categories WHERE name = 'Surgelés';

  -- 2. Clean existing tables (except users and categories) to ensure clean state
  TRUNCATE TABLE surplus CASCADE;
  TRUNCATE TABLE reservations CASCADE;
  TRUNCATE TABLE reports CASCADE;
  TRUNCATE TABLE notifications CASCADE;

  -- ==========================================
  -- SURPLUS INSERTIONS (Rabat & Casablanca)
  -- ==========================================

  -- Rabat - AVAILABLE (Fruits) by Ahmed
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Panier de légumes bio', 'Carottes, pommes de terre, et quelques tomates du potager', '3 kg', '1 semaine', now + interval '5 days', 'Agdal, Rabat', 34.0041, -6.8491, 'AVAILABLE', ahmed_id, c_fruits, now - interval '2 hours', now) RETURNING id INTO s1;

  -- Rabat - AVAILABLE (Plats) by demo
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Couscous au poulet', 'Reste du déjeuner, très bon et bien conservé', '2 portions', '2 jours', now + interval '2 days', 'Hassan, Rabat', 34.0223, -6.8335, 'AVAILABLE', demo_id, c_plats, now - interval '1 hour', now) RETURNING id INTO s2;

  -- Casa - RESERVED (Pain) by Ayoub
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Baguettes fraîches et viennoiseries', 'Achetées ce matin en trop pour une réunion', '4 baguettes, 3 pains au chocolat', '2 jours', now + interval '1 day', 'Maarif, Casablanca', 33.5855, -7.6358, 'RESERVED', ayoub_id, c_pain, now - interval '5 hours', now) RETURNING id INTO s3;

  -- Rabat - PICKED_UP (Lait) by Imad
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Lait et Yaourt', 'Packs non ouverts suite erreur de courses', '2L lait, 4 yaourts', '10 jours', now + interval '8 days', 'Hay Riad, Rabat', 33.9576, -6.8687, 'PICKED_UP', imad_id, c_lait, now - interval '3 days', now - interval '1 day') RETURNING id INTO s4;

  -- Casa - EXPIRED (Conserves) by Ayoub
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Boîtes de thon à la tomate', 'Date de péremption très proche', '5 boîtes', '1 mois', now - interval '2 days', 'Ain Diab, Casablanca', 33.5888, -7.6749, 'EXPIRED', ayoub_id, c_conserves, now - interval '10 days', now) RETURNING id INTO s5;

  -- Rabat - CANCELLED (Boissons) by Admin
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Jus d''orange pressé maison', 'Bouteille en verre', '1L', '1 jour', now + interval '12 hours', 'Centre Ville, Rabat', 34.0208, -6.8416, 'CANCELLED', admin_id, c_boissons, now - interval '2 days', now) RETURNING id INTO s6;

  -- Casa - DRAFT (Snacks) by Ayoub
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Biscuits au chocolat', 'Paquet entamé mais refermé hermétiquement', '1 demi paquet', '1 semaine', now + interval '7 days', 'Bourgogne, Casablanca', 33.5932, -7.6438, 'DRAFT', ayoub_id, c_snacks, now, now) RETURNING id INTO s7;

  -- Rabat - AVAILABLE (Surgelés) by Ahmed
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Glace Vanille Macadamia', 'Manque de place au congélateur avant un départ', '1 bac de 500ml', '3 mois', now + interval '90 days', 'Agdal, Rabat', 34.0045, -6.8495, 'AVAILABLE', ahmed_id, c_surgeles, now, now) RETURNING id INTO s8;

  -- Rabat - RESERVED (Fruits) by demo
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Pommes rouges sucrées', 'Achetées directement du marché', '2 kg', '1 semaine', now + interval '4 days', 'Hassan, Rabat', 34.0230, -6.8340, 'RESERVED', demo_id, c_fruits, now - interval '12 hours', now) RETURNING id INTO s9;

  -- Casa - PICKED_UP (Plats) by ayoub
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Tajine de viande aux pruneaux', 'Repas de fête familial en trop', '3 grandes portions', '2 jours', now + interval '1 day', 'Oulfa, Casablanca', 33.5601, -7.6710, 'PICKED_UP', ayoub_id, c_plats, now - interval '4 days', now - interval '2 days') RETURNING id INTO s10;

  -- Rabat - AVAILABLE (Pain) by imad
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Croissants pur beurre', 'Invendus de la boulangerie du quartier', '6 croissants', '1 jour', now + interval '10 hours', 'Oudayas, Rabat', 34.0321, -6.8368, 'AVAILABLE', imad_id, c_pain, now, now) RETURNING id INTO s11;

  -- Casa - AVAILABLE (Lait) by ayoub
  INSERT INTO surplus (title, description, quantity, conservation_duration, expiration_datetime, pickup_address, latitude, longitude, status, donor_id, category_id, created_at, updated_at)
  VALUES ('Fromage râpé Emmental', 'Sachet fermé acheté en double', '200g', '2 semaines', now + interval '14 days', 'Sidi Belyout, Casablanca', 33.5936, -7.6163, 'AVAILABLE', ayoub_id, c_lait, now, now) RETURNING id INTO s12;

  -- ==========================================
  -- RESERVATIONS (Combinaisons de statuts)
  -- ==========================================

  -- PENDING (sur Plats / demo) demandé par Ahmed
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s2, ahmed_id, demo_id, 'PENDING', 'Salut, je suis étudiant juste à côté, très intéressé par le couscous !', now - interval '30 mins', now);

  -- ACCEPTED (sur Pain / Ayoub) demandé par Imad
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s3, imad_id, ayoub_id, 'ACCEPTED', 'Je passe à Casablanca ce soir pour le travail, je peux passer vers 19h', now - interval '2 hours', now - interval '1 hour');

  -- WAITING_PICKUP (sur Fruits / demo) demandé par Ahmed
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s9, ahmed_id, demo_id, 'WAITING_PICKUP', 'Super, je suis en route, j''arrive dans 10 minutes !', now - interval '10 hours', now - interval '1 hour');

  -- COMPLETED (sur Lait / Imad) récupéré par Demo
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s4, demo_id, imad_id, 'COMPLETED', 'Parfait pour mes enfants, merci beaucoup !', now - interval '2 days', now - interval '1 day');

  -- COMPLETED (sur Tajine / Ayoub) récupéré par Ahmed
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s10, ahmed_id, ayoub_id, 'COMPLETED', 'Le tajine était exceptionnel, merci infiniment !', now - interval '3 days', now - interval '2 days');

  -- REJECTED (sur Fruits / Ahmed) demandé par Ayoub
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s1, ayoub_id, ahmed_id, 'REJECTED', 'Désolé tu es à Casablanca et moi à Rabat, ce n''est pas gérable', now - interval '1 hour', now);

  -- CANCELLED (sur Boissons / Admin) demandé par Imad
  INSERT INTO reservations (surplus_id, beneficiary_id, donor_id, status, message, created_at, updated_at)
  VALUES (s6, imad_id, admin_id, 'CANCELLED', 'Oups, finalement je ne peux pas me déplacer aujourd''hui', now - interval '1 day', now);

  -- ==========================================
  -- REPORTS (Modération)
  -- ==========================================

  -- Report contre s5 (Conserves expirées)
  INSERT INTO reports (reporter_id, surplus_id, reason, description, status, created_at, updated_at)
  VALUES (demo_id, s5, 'QUALITY_ISSUE', 'La date est expirée et la boîte a l''air gonflée, c''est dangereux', 'OPEN', now - interval '5 mins', now);

  -- Report contre le comportement d'Ayoub (lié à son annonce s3)
  INSERT INTO reports (reporter_id, surplus_id, reason, description, status, created_at, updated_at)
  VALUES (ahmed_id, s3, 'INAPPROPRIATE_BEHAVIOR', 'Ne s''est pas présenté au point de rendez-vous après avoir réservé', 'REVIEWED', now - interval '2 days', now - interval '1 day');

  -- ==========================================
  -- NOTIFICATIONS
  -- ==========================================

  -- Notification non lue
  INSERT INTO notifications (user_id, type, title, message, is_read, link, created_at)
  VALUES (demo_id, 'NEW_RESERVATION', 'Nouvelle demande', 'Ahmed a demandé votre annonce "Couscous au poulet"', false, '/dashboard', now - interval '30 mins');

  -- Notification lue
  INSERT INTO notifications (user_id, type, title, message, is_read, link, created_at)
  VALUES (imad_id, 'RESERVATION_ACCEPTED', 'Demande acceptée', 'Votre demande pour "Baguettes fraîches" a été acceptée par Ayoub', true, '/dashboard', now - interval '1 hour');

  -- Notification lue système
  INSERT INTO notifications (user_id, type, title, message, is_read, link, created_at)
  VALUES (ahmed_id, 'SYSTEM_ALERT', 'Bienvenue !', 'Bienvenue sur la nouvelle version de FoodShare ! Découvrez les nouvelles catégories.', true, '/', now - interval '2 days');

END $$;
