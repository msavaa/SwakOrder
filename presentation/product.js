/**
 * SwakOrder Product Catalog & PHP Pricing
 * Points to images/ folder and supports both backend /api/products and demo mode
 */

const SWAK_DEFAULT_PRODUCTS = [
  // BURGERS
  {
    name: 'Cheeseburger',
    category: 'Burgers',
    price: 75,
    available: true,
    image: 'images/Cheeseburger.jpg',
    description: 'Classic grilled beef patty with melted cheddar cheese.'
  },
  {
    name: 'Cheesy Bacon Burger',
    category: 'Burgers',
    price: 105,
    available: true,
    image: 'images/Cheesy Bacon Burger.png',
    description: 'Beef patty topped with crispy bacon strips, lettuce, tomato, and cheese.'
  },
  {
    name: 'Chicken Burger',
    category: 'Burgers',
    price: 89,
    available: true,
    image: 'images/Chicken Burger.png',
    description: 'Crispy golden chicken fillet with cheddar cheese, lettuce, and house mayo.'
  },
  {
    name: 'Ultimate Burger',
    category: 'Burgers',
    price: 159,
    available: true,
    image: 'images/Ultimate Burger.jpg',
    description: 'Juicy double-stacked cheeseburger served with crispy fries.'
  },

  // PASTA
  {
    name: 'Spaghetti',
    category: 'Pasta',
    price: 79,
    available: true,
    image: 'images/Spaghetti.jpeg',
    description: 'Filipino-style sweet-savory meaty spaghetti topped with grated cheese.'
  },
  {
    name: 'Carbonara',
    category: 'Pasta',
    price: 99,
    available: true,
    image: 'images/Carbonara.jpeg',
    description: 'Creamy white sauce pasta tossed with smoky ham/bacon bits and parmesan.'
  },
  {
    name: 'Mac & Cheese',
    category: 'Pasta',
    price: 95,
    available: true,
    image: 'images/Mac N Cheese.jpeg',
    description: 'Baked elbow macaroni smothered in rich, bubbly three-cheese sauce.'
  },
  {
    name: 'Chicken Pesto',
    category: 'Pasta',
    price: 119,
    available: true,
    image: 'images/Chicken Pesto.jpeg',
    description: 'Penne pasta coated in basil pesto topped with grilled chicken breast slices.'
  },

  // RICE MEALS
  {
    name: 'Shanghai Rice',
    category: 'Rice Meals',
    price: 85,
    available: true,
    image: 'images/Shanghai Rice.jpeg',
    description: 'Crispy Lumpiang Shanghai served with seasoned fried rice and sweet chili dip.'
  },
  {
    name: 'Lechon Kawali',
    category: 'Rice Meals',
    price: 129,
    available: true,
    image: 'images/Lechon Kawali and Rice.jpeg',
    description: 'Crispy deep-fried pork belly served with steamed white rice and liver sauce.'
  },
  {
    name: 'Buttered Shrimp',
    category: 'Rice Meals',
    price: 145,
    available: true,
    image: 'images/Buttered Shrimp and Rice.jpeg',
    description: 'Succulent shrimp simmered in rich garlic-herb butter sauce with steamed rice.'
  },
  {
    name: 'Chicken Cordon Bleu',
    category: 'Rice Meals',
    price: 135,
    available: true,
    image: 'images/Chicken Corrdon Bleu and Rice.jpeg',
    description: 'Breaded chicken roll stuffed with ham and cheese, served with fried rice.'
  },

  // PIZZA
  {
    name: 'Hawaiian',
    category: 'Pizza',
    price: 189,
    available: true,
    image: 'images/Hawaiian Pizza.jpg',
    description: 'Classic ham, sweet pineapple chunks, and melted mozzarella cheese.'
  },
  {
    name: 'Pepperoni',
    category: 'Pizza',
    price: 199,
    available: true,
    image: 'images/Pepperoni Pizza.jpg',
    description: 'Loaded with savory pepperoni slices over rich tomato sauce and mozzarella.'
  },
  {
    name: 'Cheese',
    category: 'Pizza',
    price: 169,
    available: true,
    image: 'images/Cheese Pizza.jpeg',
    description: 'Extra-stretchy mozzarella and cheddar cheese blend on crispy golden crust.'
  },
  {
    name: 'Mushroom',
    category: 'Pizza',
    price: 179,
    available: true,
    image: 'images/Mushroom Pizza.jpg',
    description: 'Creamy garlic-white sauce pizza topped with roasted button mushrooms.'
  }
];

function getProductImage(productName) {
  if (!productName) return '';
  const match = SWAK_DEFAULT_PRODUCTS.find(
    (p) => p.name.toLowerCase() === productName.trim().toLowerCase()
  );
  return match ? match.image : '';
}