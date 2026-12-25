// SAMPLE ONLY: the school's 2026 menu, five rotating weeks. Replace with 2027's when published.
// Each meal is [dish, what is in it]. Days run Monday to Friday.
const MENU_IS_SAMPLE = true;
const B = {
  cerealFruit: ['Breakfast cereals', 'Wholegrain mixed cereals, fresh fruit'],
  cerealRaisin: ['Breakfast cereals', 'Wholegrain mixed cereals, raisins'],
  jam: ['Strawberry jam sandwich', 'Wholemeal bread, strawberry jam'],
  oatApple: ['Oats porridge with apples', 'Oats, apples'],
  honeyBun: ['Honey chicken bun', 'Steamed wholegrain bun'],
  pandan: ['Pandan mini mantou', 'Steamed wholegrain bun'],
  sweetPotato: ['Sweet potato mini mantou', 'Steamed wholegrain bun'],
  eggTomato: ['Boiled egg with cherry tomatoes', 'Hard-boiled egg, cherry tomatoes']
};
const T = {
  omelette: ['Omelette', 'Egg, milk, carrot, mushrooms'],
  pizza: ['Pizza toast', 'Wholemeal bread, tomato paste, mushroom, reduced-fat cheese'],
  applePancake: ['Apple pancake', 'Wholegrain pancake, milk, apple'],
  waffle: ['Brussels waffle with applesauce', 'Wholegrain waffle, egg, applesauce'],
  french: ['French toast with fresh fruit', 'Wholemeal bread, fresh fruit']
};
const L = {
  fishSoup: ['Sliced fish soup', 'Brown rice vermicelli, fish, tofu, tomatoes, chye sim'],
  chickenRice: ['Hainanese chicken rice', 'Brown rice, ginger chicken, cucumber, winter melon soup']
};
const MENU = [
  { breakfast: [B.cerealFruit, ['Wholemeal lotus bun', 'Steamed bun'], B.oatApple, B.sweetPotato, B.jam],
    lunch: [['Oishi yakisoba', 'Wholemeal noodles, fish, carrots, cabbage'], ['Bibimbap', 'Brown rice, chicken, vegetables, egg, tomato sesame sauce'], ['Chicken burrito bowl', 'Brown rice, chicken, corn, tomatoes, cucumber'], ['Sweet and sour fish rice', 'Brown rice, pan-fried fish, tomatoes, cucumber'], ['Spaghetti bolognese', 'Wholemeal spaghetti, chicken, tomato sauce, cabbage']],
    tea: [T.applePancake, T.waffle, ['Scrambled egg with cheese', 'Egg, reduced-fat cheese'], ['Sweet corn soup with toast', 'Sweet corn, milk, wholemeal toast'], ['Yogurt with fresh fruit', 'Low-fat yogurt, fresh fruit']] },
  { breakfast: [['Oats porridge', 'Oats, raisins'], ['Yogurt with fresh fruit', 'Low-fat yogurt, fresh fruit'], B.cerealRaisin, B.pandan, ['Boiled egg with cherry tomatoes', 'Hard-boiled egg, cherry tomatoes, soya milk']],
    lunch: [['Vietnamese macaroni soup', 'Wholemeal macaroni, chicken, corn, carrot, xiao bai chye'], ['Pumpkin fish porridge', 'Brown rice, fish, pumpkin, cauliflower'], ['Nanyang stir-fry vermicelli', 'Minced chicken, bean curd, cabbage, egg'], ['Traffic light spaghetti aglio olio', 'Wholemeal spaghetti, fish, mushrooms, capsicums'], L.chickenRice],
    tea: [T.omelette, ['Teriyaki chicken bun', 'Steamed wholegrain bun'], T.pizza, ['French toast with fresh fruit', 'Wholemeal bread, soya milk, fresh fruit'], ['Carrot muffin', 'Wholemeal flour, carrot, egg']] },
  { breakfast: [B.cerealRaisin, ['Red bean bun', 'Steamed wholemeal bun'], B.oatApple, B.honeyBun, B.jam],
    lunch: [['Baked teriyaki chicken', 'Brown rice, chicken, carrot, broccoli'], L.fishSoup, ['Little pot chicken stew', 'Brown rice, chicken, mushrooms, carrots, potatoes'], ['Soy stir-fry fish pasta', 'Wholemeal pasta, fish, broccoli, carrots'], ['Bee hoon soto', 'Wholemeal vermicelli, chicken, egg, xiao bai chye']],
    tea: [['Scrambled egg with cheese', 'Egg, cheese'], T.applePancake, B.eggTomato, ['Wholegrain bread with dhal dip', 'Toast, lentil puree'], ['Banana muffin', 'Wholemeal flour, banana, egg']] },
  { breakfast: [B.honeyBun, ['Yogurt with raisins', 'Low-fat yogurt, raisins'], B.jam, B.cerealFruit, ['Sweet potato mini mantou', 'Steamed wholegrain bun, soya milk']],
    lunch: [['ABC soup', 'Brown rice, chicken, tomatoes, carrot, potatoes, onions'], ['Stir-fry fish fusilli', 'Wholemeal fusilli, fish, spinach, mushrooms, carrots'], ['Tau eu kay (soy sauce chicken)', 'Brown rice, chicken, egg, bean curd, mushrooms'], ['Tomato tuna spaghetti', 'Wholemeal spaghetti, tuna, carrot, broccoli'], ['Oriental fried rice', 'Brown rice, beans, carrots, egg, lotus root chicken soup']],
    tea: [T.omelette, ['Banana pancake', 'Wholegrain pancake, milk, banana'], T.pizza, T.french, T.waffle] },
  { breakfast: [B.pandan, B.oatApple, B.jam, ['Breakfast cereals', 'Wholegrain mixed cereals, golden raisins'], B.eggTomato],
    lunch: [['Grilled chicken chop', 'Mushroom sauce, carrots, broccoli, pasta'], L.fishSoup, L.chickenRice, ['Ipoh claypot hor fun', 'Wholemeal noodles, chicken, mushrooms, chye sim'], ['Teriyaki fish pasta', 'Wholemeal pasta, fish, cauliflower, carrot']],
    tea: [['Yogurt with fresh fruit', 'Low-fat yogurt, fresh fruit'], ['Corn pancake', 'Wholegrain pancake, milk, corn'], ['Creamy pumpkin carrot soup', 'Pumpkin, carrot, onion, garlic, croutons'], ['Red bean bun', 'Steamed wholemeal bun'], ['Honey chicken bun', 'Steamed wholegrain bun']] }
];
const MEAL_OF = { 'Breakfast': 'breakfast', 'Lunch': 'lunch', 'Tea break': 'tea' };
// Sample rule: the nth Monday of the month picks week n.
function mealFor(iso, title) {
  const meal = MEAL_OF[title];
  if (!meal) return null;
  const day = weekday(iso) - 1, monday = addDays(iso, -day);
  return MENU[Math.min(Math.ceil(Number(monday.slice(8)) / 7), 5) - 1][meal][day];
}
