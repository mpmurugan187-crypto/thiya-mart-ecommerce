INSERT INTO products (id, name, category, unit, price, image, featured, position)
VALUES
  ('tomatoes', 'Farm Fresh Tomatoes', 'produce', '500 g', 3200, '/img/tomatoes.webp', true, 0),
  ('rice', 'Ponni Boiled Rice', 'grains', '1 kg', 7900, '/img/rice.webp', true, 1),
  ('turmeric', 'Turmeric Powder', 'spices', '100 g', 4500, '/img/turmeric.webp', true, 2),
  ('ghee', 'Pure Cow Ghee', 'oils', '200 ml', 24900, '/img/ghee.webp', true, 3),
  ('bananas', 'Poovan Bananas', 'produce', '6 pieces', 5500, '/img/bananas.webp', false, 4),
  ('toor-dal', 'Toor Dal', 'grains', '500 g', 10800, '/img/toor-dal.webp', false, 5),
  ('murukku', 'Traditional Murukku', 'snacks', '200 g', 8900, '/img/murukku.webp', false, 6),
  ('coffee', 'South Indian Filter Coffee', 'snacks', '200 g', 15900, '/img/coffee.webp', false, 7),
  ('onions', 'Small Onions', 'produce', '500 g', 5800, '/img/onions.webp', false, 8),
  ('cumin', 'Whole Cumin Seeds', 'spices', '100 g', 6200, '/img/cumin.webp', false, 9),
  ('coconut-oil', 'Cold Pressed Coconut Oil', 'oils', '500 ml', 22900, '/img/coconut-oil.webp', false, 10),
  ('dishwash', 'Lime Dishwashing Liquid', 'home', '500 ml', 9800, '/img/dishwash.webp', false, 11)
ON CONFLICT (id) DO NOTHING;
