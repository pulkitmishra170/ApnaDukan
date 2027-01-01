/*! Copyright (c) 2026 pulkitmishra170. All rights reserved. No copying, reuse or redistribution without written permission. */
/* ApnaDukan — seed catalogue (December 2026 market rates, ₹ INR), settings and demo records */
(function () {
  'use strict';
  const AD = window.AD;
  AD.VERSION = '1.2.7';   /* shown in Admin → Shop settings; what changed is in CHANGELOG.md */

  AD.CATEGORIES = [
    { id: 'veg', name: 'Fresh Vegetables', short: 'Vegetables', icon: 'carrot', color: '#15803D', tint: '#dcfce7' },
    { id: 'fruits', name: 'Fresh Fruits', short: 'Fruits', icon: 'apple', color: '#dc2626', tint: '#fee2e2' },
    { id: 'grains', name: 'Atta, Rice & Grains', short: 'Atta & Rice', icon: 'wheat', color: '#b45309', tint: '#fef3c7' },
    { id: 'dals', name: 'Dals & Pulses', short: 'Dals', icon: 'bean', color: '#a16207', tint: '#fef9c3' },
    { id: 'oils', name: 'Cooking Oils & Ghee', short: 'Oils & Ghee', icon: 'droplet', color: '#c2410c', tint: '#ffedd5' },
    { id: 'dairy', name: 'Dairy & Bakery', short: 'Dairy & Bread', icon: 'milk', color: '#1d4ed8', tint: '#dbeafe' },
    { id: 'sweets', name: 'Sweets & Mithai', short: 'Sweets', icon: 'mithai', color: '#be185d', tint: '#fce7f3' },
    { id: 'spices', name: 'Spices, Sugar, Tea & Coffee', short: 'Spices & Tea', icon: 'coffee', color: '#9a3412', tint: '#fde8d7' },
    { id: 'drinks', name: 'Drinks & Beverages', short: 'Drinks', icon: 'cupSoda', color: '#0e7490', tint: '#cffafe' },
    { id: 'snacks', name: 'Snacks & Household Essentials', short: 'Snacks & Home', icon: 'cookie', color: '#6d28d9', tint: '#ede9fe' }
  ];
  AD.catById = id => AD.CATEGORIES.find(c => c.id === id);
  AD.UNITS = ['kg', 'L', 'dozen', 'pack', 'jar', 'pc', 'bunch'];
  AD.GST_SLABS = [0, 5, 12, 18, 40];   // 40%: soft drinks and other sweetened or caffeinated drinks (GST from 22 Sep 2025)

  /* Bundled photos in img/<SKU>.jpg: the shop's own photos, or freely licensed from Wikimedia Commons (authors and licences in img/CREDITS.md).
     Products not listed here show a generated drawing (js/art.js). The admin can upload a photo for any product. */
  const PHOTOS = ['VEG001', 'VEG002', 'VEG003', 'VEG004', 'VEG005', 'VEG006', 'VEG007', 'VEG008', 'VEG009', 'VEG010',
    'VEG011', 'VEG012', 'VEG013', 'VEG014', 'VEG015', 'VEG016', 'VEG017', 'VEG018', 'VEG019', 'VEG020', 'VEG021', 'VEG022',
    'VEG023', 'VEG024', 'VEG025', 'VEG026', 'VEG027', 'VEG028', 'VEG029', 'VEG030', 'VEG031', 'VEG032', 'VEG033',
    'VEG034', 'VEG035', 'VEG036', 'VEG037', 'VEG038', 'VEG039', 'VEG040', 'VEG041',
    'FRT001', 'FRT002', 'FRT003', 'FRT004', 'FRT005', 'FRT006', 'FRT007', 'FRT008', 'FRT009', 'FRT010', 'FRT011', 'FRT012', 'FRT013', 'FRT014',
    'FRT015', 'FRT016', 'FRT017', 'FRT018', 'FRT019', 'FRT020', 'FRT021',
    'GRN001', 'GRN002', 'GRN003', 'GRN004', 'GRN005', 'GRN006',
    'GRN007', 'GRN008', 'GRN009', 'GRN010', 'GRN011', 'GRN012', 'GRN013', 'GRN014', 'GRN015', 'GRN016', 'GRN017', 'GRN018', 'GRN019', 'GRN020',
    'GRN021', 'GRN022', 'GRN023', 'GRN024', 'GRN025',
    'DAL001', 'DAL002', 'DAL003', 'DAL004', 'DAL005', 'DAL006', 'DAL007', 'DAL008', 'DAL009', 'DAL010', 'DAL011', 'DAL012', 'DAL013', 'DAL014',
    'DAL015', 'DAL016', 'DAL017',
    'OIL001', 'OIL002', 'OIL003', 'OIL004', 'OIL005',
    'OIL006', 'OIL007', 'OIL008', 'OIL009', 'OIL010', 'OIL011', 'OIL012',
    'OIL013', 'OIL014',
    'DRY001', 'DRY002', 'DRY003', 'DRY004', 'DRY005',
    'DRY006', 'DRY007', 'DRY008', 'DRY009', 'DRY010', 'DRY011', 'DRY012', 'DRY013', 'DRY014', 'DRY015', 'DRY016', 'DRY017',
    'DRY018', 'DRY019', 'DRY020', 'DRY021', 'DRY022',
    'SPC001', 'SPC002', 'SPC003', 'SPC004', 'SPC005', 'SPC006', 'SPC007',
    'SPC008', 'SPC009', 'SPC010', 'SPC011', 'SPC012', 'SPC013', 'SPC014', 'SPC015', 'SPC016', 'SPC017', 'SPC018', 'SPC019', 'SPC020', 'SPC021', 'SPC022', 'SPC023',
    'SPC024', 'SPC025', 'SPC026', 'SPC027', 'SPC028', 'SPC029', 'SPC030', 'SPC031',
    'SNK001', 'SNK002', 'SNK003', 'SNK004', 'SNK005',
    'SNK006', 'SNK007', 'SNK008', 'SNK009', 'SNK010', 'SNK011', 'SNK012', 'SNK013', 'SNK014', 'SNK015', 'SNK016',
    'SNK017', 'SNK018', 'SNK019', 'SNK020', 'SNK021', 'SNK022', 'SNK023', 'SNK024', 'SNK025', 'SNK026', 'SNK027', 'SNK028',
    'SNK029', 'SNK030', 'SNK031', 'SNK032', 'SNK033', 'SNK034',
    'DRK001', 'DRK002', 'DRK003', 'DRK004', 'DRK005', 'DRK006', 'DRK007', 'DRK008', 'DRK009', 'DRK010', 'DRK011', 'DRK012', 'DRK013', 'DRK014',
    'DRK015', 'DRK016', 'DRK017', 'DRK018', 'DRK019', 'DRK020', 'DRK021', 'DRK022', 'DRK023', 'DRK024', 'DRK025', 'DRK026', 'DRK027',
    'SWT001', 'SWT002', 'SWT003', 'SWT004', 'SWT005', 'SWT006', 'SWT007', 'SWT008', 'SWT009', 'SWT010', 'SWT011', 'SWT012', 'SWT013', 'SWT014', 'SWT015', 'SWT016', 'SWT017', 'SWT018', 'SWT019', 'SWT020', 'SWT021', 'SWT022', 'SWT023', 'SWT024', 'SWT025', 'SWT026', 'SWT027'];
  const HERO_PHOTO = 'img/hero.jpg';
  const V = {
    kg: [{ l: '250 g', m: 0.25 }, { l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }, { l: '2 kg', m: 2, d: 2 }],
    small: [{ l: '100 g', m: 0.1 }, { l: '250 g', m: 0.25 }, { l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }],
    half: [{ l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }, { l: '2 kg', m: 2, d: 2 }],
    flour: [{ l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }],
    bulk: [{ l: '1 kg', m: 1 }, { l: '5 kg', m: 5, d: 3 }, { l: '10 kg', m: 10, d: 5 }],
    oil: [{ l: '1 L', m: 1 }, { l: '5 L', m: 5, d: 4 }]
  };
  const SW = [{ l: '250 g', m: 0.25 }, { l: '500 g', m: 0.5 }, { l: '1 kg', m: 1, d: 3 }];   // sweets, priced per kg, sold by the box
  const SP = [{ l: '50 g', m: 0.05 }, { l: '100 g', m: 0.1 }, { l: '250 g', m: 0.25 }];   // whole spices, priced per kg
  const SEED = [{ l: '100 g', m: 0.1 }, { l: '250 g', m: 0.25 }, { l: '500 g', m: 0.5 }];   // seeds sold loose, priced per kg

  // [sku, name, search aliases, category, stock unit, price/unit, MRP/unit, GST %, stock, pack sizes, (unused), featured]
  const RAW = [
    ['VEG001', 'Onion', 'pyaz kanda pyaaz', 'veg', 'kg', 84, 99, 0, 120, V.kg, '', 1],
    ['VEG002', 'Tomato', 'tamatar', 'veg', 'kg', 44, 55, 0, 90, V.kg, '1546094096-0df4bcaaa337', 1],
    ['VEG003', 'Potato', 'aloo batata', 'veg', 'kg', 28, 35, 0, 200, V.kg, '1518977676601-b53f82aba655', 1],
    ['VEG004', 'Cauliflower', 'gobi phool gobhi', 'veg', 'kg', 50, 60, 0, 40, V.half, '', 0],
    ['VEG005', 'Brinjal (Baingan)', 'baingan vangi eggplant', 'veg', 'kg', 50, 62, 0, 35, V.half, '', 0],
    ['VEG006', 'Cabbage', 'patta gobhi kobi', 'veg', 'kg', 34, 42, 0, 45, V.half, '', 0],
    ['VEG007', 'Green Capsicum', 'shimla mirch bell pepper', 'veg', 'kg', 72, 88, 0, 30, V.kg, '1563565375-f3fdfdbefa83', 0],
    ['VEG008', 'Garlic', 'lehsun lasun', 'veg', 'kg', 200, 240, 0, 25, V.small, '1540148426945-6cf22a6b2383', 0],
    ['VEG009', 'Ginger', 'adrak ale', 'veg', 'kg', 190, 230, 0, 8, V.small, '', 0],
    ['VEG010', 'Green Chilli', 'hari mirch mirchi', 'veg', 'kg', 85, 100, 0, 15, V.small, '', 0],
    /* added 18 Dec 2026, priced from that day's Pune mandi rates (2× the median modal rate, MRP 1.2× the price) */
    ['VEG011', 'Carrot', 'gajar', 'veg', 'kg', 30, 36, 0, 40, V.kg, '', 0],
    ['VEG012', 'Lady Finger (Bhindi)', 'bhindi bhendi okra ladyfinger', 'veg', 'kg', 80, 96, 0, 25, V.half, '', 0],
    ['VEG013', 'Bottle Gourd (Lauki)', 'lauki dudhi doodhi ghiya', 'veg', 'kg', 33, 40, 0, 30, V.half, '', 0],
    ['VEG014', 'Bitter Gourd (Karela)', 'karela karle', 'veg', 'kg', 60, 72, 0, 20, V.half, '', 0],
    ['VEG015', 'Cucumber', 'kheera kakdi kakadi', 'veg', 'kg', 45, 54, 0, 40, V.half, '', 0],
    ['VEG016', 'Green Peas (Matar)', 'matar vatana peas', 'veg', 'kg', 100, 120, 0, 30, V.kg, '', 0],
    ['VEG017', 'Beetroot', 'chukandar beet', 'veg', 'kg', 37, 44, 0, 25, V.half, '', 0],
    ['VEG018', 'Radish (Mooli)', 'mooli mula muli', 'veg', 'pc', 21, 25, 0, 30, [{ l: '1 pc', m: 1 }, { l: '2 pcs', m: 2 }, { l: '4 pcs', m: 4, d: 3 }], '', 0],
    ['VEG019', 'French Beans', 'beans farasbi fansi', 'veg', 'kg', 62, 74, 0, 25, V.kg, '', 0],
    ['VEG020', 'Drumstick (Shevga)', 'sahjan shevga shevgyachya moringa', 'veg', 'kg', 93, 112, 0, 15, V.kg, '', 0],
    ['VEG021', 'Sweet Potato (Ratale)', 'shakarkand ratale ratali', 'veg', 'kg', 50, 60, 0, 30, V.half, '', 0],
    ['VEG022', 'Lemon (Nimbu)', 'nimbu limbu lime', 'veg', 'kg', 86, 103, 0, 15, V.small, '', 0],
    ['VEG023', 'Ridge Gourd (Turai)', 'turai dodka tori', 'veg', 'kg', 70, 84, 0, 20, V.half, '', 0],
    ['VEG024', 'Red Pumpkin (Lal Bhopla)', 'kaddu bhopla pumpkin', 'veg', 'kg', 50, 60, 0, 20, V.half, '', 0],
    ['VEG025', 'Ivy Gourd (Tondli)', 'tondli tendli kundru', 'veg', 'kg', 47, 56, 0, 20, V.half, '', 0],
    ['VEG026', 'Cluster Beans (Gavar)', 'gavar guar', 'veg', 'kg', 120, 144, 0, 15, V.small, '', 0],
    ['VEG027', 'Pointed Gourd (Parval)', 'parwal parval', 'veg', 'kg', 70, 84, 0, 15, V.half, '', 0],
    ['VEG028', 'Chayote (Chow Chow)', 'chow chow chayote bangalore vangi', 'veg', 'kg', 27, 32, 0, 15, V.half, '', 0],
    ['VEG029', 'Elephant Yam (Suran)', 'suran jimikand yam', 'veg', 'kg', 50, 60, 0, 15, V.half, '', 0],
    ['VEG030', 'Spinach (Palak)', 'palak spinach', 'veg', 'bunch', 18, 22, 0, 40, [{ l: '1 bunch', m: 1 }, { l: '2 bunches', m: 2 }, { l: '5 bunches', m: 5, d: 3 }], '', 0],
    ['VEG031', 'Coriander (Kothimbir)', 'dhaniya kothimbir cilantro', 'veg', 'bunch', 11, 13, 0, 50, [{ l: '1 bunch', m: 1 }, { l: '2 bunches', m: 2 }, { l: '5 bunches', m: 5, d: 3 }], '', 0],
    ['VEG032', 'Methi (Fenugreek Leaves)', 'methi fenugreek', 'veg', 'bunch', 22, 26, 0, 30, [{ l: '1 bunch', m: 1 }, { l: '2 bunches', m: 2 }, { l: '5 bunches', m: 5, d: 3 }], '', 0],
    ['VEG033', 'Mint (Pudina)', 'pudina mint', 'veg', 'bunch', 18, 22, 0, 25, [{ l: '1 bunch', m: 1 }, { l: '2 bunches', m: 2 }, { l: '5 bunches', m: 5, d: 3 }], '', 0],
    /* added 19 Dec 2026 at typical Pune prices; raw banana and arbi follow the daily mandi update */
    ['VEG034', 'Spring Onion (Kanda Pat)', 'kanda pat hara pyaz hari pyaaz spring onion scallion', 'veg', 'bunch', 20, 25, 0, 25, [{ l: '1 bunch', m: 1 }, { l: '2 bunches', m: 2 }, { l: '5 bunches', m: 5, d: 3 }], '', 0],
    ['VEG035', 'Sweet Corn', 'makka bhutta butta sweet corn american corn', 'veg', 'pc', 25, 30, 0, 40, [{ l: '1 cob', m: 1 }, { l: '3 cobs', m: 3, d: 3 }, { l: '6 cobs', m: 6, d: 5 }], '', 0],
    ['VEG036', 'Button Mushroom', 'mushroom khumb alambe button mushroom', 'veg', 'pack', 60, 70, 0, 20, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }], '', 0],
    ['VEG037', 'Broccoli', 'broccoli hari gobhi', 'veg', 'kg', 160, 190, 0, 10, [{ l: '250 g', m: 0.25 }, { l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }], '', 0],
    ['VEG038', 'Raw Banana (Kacchi Kela)', 'kachcha kela kacche kele plantain raw banana', 'veg', 'kg', 50, 60, 0, 25, V.half, '', 0],
    ['VEG039', 'Arbi (Colocasia)', 'arbi arvi alu kanda colocasia taro', 'veg', 'kg', 70, 85, 0, 20, V.half, '', 0],
    ['VEG040', 'Dill (Shepu)', 'shepu suva soya sowa dill', 'veg', 'bunch', 20, 25, 0, 20, [{ l: '1 bunch', m: 1 }, { l: '2 bunches', m: 2 }, { l: '5 bunches', m: 5, d: 3 }], '', 0],
    ['VEG041', 'Curry Leaves (Kadipatta)', 'kadipatta kadhi patta kadhilimb curry leaves', 'veg', 'bunch', 10, 12, 0, 40, [{ l: '1 bunch', m: 1 }, { l: '3 bunches', m: 3, d: 3 }], '', 0],

    ['FRT001', 'Banana (Robusta)', 'kela keli', 'fruits', 'dozen', 48, 60, 0, 40, [{ l: '6 pcs', m: 0.5 }, { l: '12 pcs', m: 1 }, { l: '24 pcs', m: 2, d: 3 }], '1571771894821-ce9b6c11b08e', 1],
    ['FRT002', 'Fresh Apples (Shimla)', 'seb apple', 'fruits', 'kg', 160, 199, 0, 50, V.half, '1560806887-1e4cd0b6cbd6', 1],
    ['FRT003', 'Pomegranate', 'anar', 'fruits', 'kg', 150, 180, 0, 6, V.half, '1541344999736-83eca272f6fc', 0],
    ['FRT004', 'Nagpur Oranges', 'santra santre', 'fruits', 'kg', 90, 110, 0, 60, V.half, '1547514701-42782101795e', 1],
    /* added 18 Dec 2026, priced from that day's mandi rates (Pune; muskmelon Maharashtra): 2× the median modal rate, MRP 1.2× the price */
    ['FRT005', 'Amla (Indian Gooseberry)', 'amla awla avla gooseberry', 'fruits', 'kg', 110, 132, 0, 20, V.half, '', 0],
    ['FRT006', 'Chikoo (Sapota)', 'chikoo chiku sapota sapodilla', 'fruits', 'kg', 82, 98, 0, 25, V.half, '', 0],
    ['FRT007', 'Green Grapes', 'angoor draksha grapes', 'fruits', 'kg', 200, 240, 0, 20, V.half, '', 1],
    ['FRT008', 'Guava (Peru)', 'amrood peru guava', 'fruits', 'kg', 60, 72, 0, 30, V.half, '', 0],
    ['FRT009', 'Mosambi (Sweet Lime)', 'mosambi mausambi sweet lime', 'fruits', 'kg', 70, 84, 0, 40, V.half, '', 0],
    ['FRT010', 'Papaya', 'papita papai papaya', 'fruits', 'kg', 30, 36, 0, 30, [{ l: '1 kg', m: 1 }, { l: '2 kg', m: 2 }], '', 0],
    ['FRT011', 'Pineapple', 'ananas pineapple', 'fruits', 'pc', 100, 120, 0, 20, [{ l: '1 pc', m: 1 }, { l: '2 pcs', m: 2, d: 3 }], '', 0],
    ['FRT012', 'Custard Apple (Sitaphal)', 'sitaphal seetaphal sharifa custard apple', 'fruits', 'kg', 110, 132, 0, 15, V.half, '', 0],
    ['FRT013', 'Watermelon', 'tarbooj kalingad watermelon', 'fruits', 'kg', 17, 20, 0, 60, [{ l: '1 kg', m: 1 }, { l: '3 kg', m: 3 }, { l: '5 kg', m: 5, d: 3 }], '', 0],
    ['FRT014', 'Muskmelon', 'kharbuja kharbooja muskmelon cantaloupe', 'fruits', 'kg', 40, 48, 0, 25, [{ l: '1 kg', m: 1 }, { l: '2 kg', m: 2, d: 2 }], '', 0],
    /* added 19 Dec 2026 at typical Pune prices; pear and ber follow the daily mandi update */
    ['FRT015', 'Mahabaleshwar Strawberry', 'strawberry strawberries mahabaleshwar', 'fruits', 'kg', 300, 360, 0, 15, [{ l: '200 g box', m: 0.2 }, { l: '500 g', m: 0.5 }, { l: '1 kg', m: 1, d: 3 }], '', 1],
    ['FRT016', 'Kiwi', 'kiwi kiwifruit', 'fruits', 'pack', 90, 110, 0, 20, [{ l: 'Pack of 3', m: 1 }, { l: 'Pack of 6', m: 2, d: 5 }], '', 0],
    ['FRT017', 'Pear (Nashpati)', 'nashpati naspati pear babugosha', 'fruits', 'kg', 160, 190, 0, 20, V.half, '', 0],
    ['FRT018', 'Black Grapes', 'kale angoor kali draksha black grapes', 'fruits', 'kg', 120, 140, 0, 25, V.half, '', 0],
    ['FRT019', 'Tender Coconut (Shahale)', 'shahale naral nariyal pani tender coconut', 'fruits', 'pc', 50, 60, 0, 30, [{ l: '1 pc', m: 1 }, { l: '3 pcs', m: 3, d: 5 }], '', 0],
    ['FRT020', 'Dragon Fruit', 'dragon fruit kamalam pitaya', 'fruits', 'pc', 80, 100, 0, 15, [{ l: '1 pc', m: 1 }, { l: '3 pcs', m: 3, d: 5 }], '', 0],
    ['FRT021', 'Ber (Bor)', 'bor ber bore boran jujube', 'fruits', 'kg', 80, 100, 0, 20, V.half, '', 0],

    ['GRN001', 'Chakki Fresh Atta', 'gehu wheat flour aata', 'grains', 'kg', 40, 48, 5, 150, [{ l: '1 kg', m: 1 }, { l: '5 kg', m: 5, d: 2.5 }, { l: '10 kg', m: 10, d: 4 }], '1574323347407-f5e1ad6d020b', 1],
    ['GRN002', 'Everyday Kolam / Sona Masoori Rice', 'chawal tandul rice', 'grains', 'kg', 48, 58, 5, 180, V.bulk, '1586201375761-83865001e31c', 0],
    ['GRN003', 'Premium Basmati Rice', 'chawal basmati', 'grains', 'kg', 125, 160, 5, 70, [{ l: '1 kg', m: 1 }, { l: '5 kg', m: 5, d: 4 }], '', 1],
    ['GRN004', 'Besan (Gram Flour)', 'besan chana flour', 'grains', 'kg', 100, 120, 5, 45, V.flour, '', 0],
    ['GRN005', 'Suji / Rava', 'sooji semolina rawa', 'grains', 'kg', 46, 55, 5, 50, V.flour, '', 0],
    ['GRN006', 'Jowar Flour', 'jowar atta sorghum bhakri', 'grains', 'kg', 48, 60, 0, 9, V.flour, '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices; those made from wheat, rice, bajra, ragi or maize follow the daily mandi update */
    ['GRN007', 'Bajra Flour', 'bajri bajra atta pearl millet bhakri', 'grains', 'kg', 60, 70, 0, 30, V.flour, '', 0],
    ['GRN008', 'Nachni (Ragi) Flour', 'nachni nachani ragi finger millet atta', 'grains', 'kg', 80, 95, 0, 25, V.flour, '', 0],
    ['GRN009', 'Rajgira (Amaranth Seeds)', 'rajgira ramdana amaranth', 'grains', 'kg', 140, 170, 0, 15, V.flour, '', 0],
    ['GRN010', 'Makka (Maize) Flour', 'makka makai maize corn atta', 'grains', 'kg', 45, 55, 0, 20, V.flour, '', 0],
    ['GRN011', 'Maida', 'maida refined flour', 'grains', 'kg', 45, 55, 5, 50, V.flour, '', 0],
    ['GRN012', 'Daliya (Broken Wheat)', 'daliya dalia lapsi broken wheat', 'grains', 'kg', 50, 60, 5, 30, V.flour, '', 0],
    ['GRN013', 'Whole Wheat (Gehu)', 'gehu gahu wheat grain', 'grains', 'kg', 38, 45, 0, 100, V.bulk, '', 0],
    ['GRN014', 'Rice Flour', 'chawal atta tandul pith rice flour', 'grains', 'kg', 55, 65, 5, 30, V.flour, '', 0],
    ['GRN015', 'Indrayani Rice', 'indrayani chawal tandul rice', 'grains', 'kg', 75, 90, 5, 80, V.bulk, '', 1],
    ['GRN016', 'Brown Rice', 'brown rice chawal', 'grains', 'kg', 110, 130, 5, 25, V.flour, '', 0],
    ['GRN017', 'Poha (Flattened Rice)', 'poha pohe chivda flattened rice', 'grains', 'kg', 60, 72, 5, 50, V.flour, '', 0],
    ['GRN018', 'Murmura (Puffed Rice)', 'murmura kurmura churmure puffed rice', 'grains', 'kg', 70, 85, 5, 30, [{ l: '250 g', m: 0.25 }, { l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }], '', 0],
    ['GRN019', 'Sabudana', 'sabudana sago tapioca pearls', 'grains', 'kg', 90, 110, 5, 30, V.flour, '', 0],
    ['GRN020', 'Rolled Oats', 'oats rolled oats', 'grains', 'kg', 180, 220, 5, 20, V.flour, '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices; barley follows the daily mandi update */
    ['GRN021', 'Quinoa', 'quinoa kinwa', 'grains', 'kg', 500, 600, 5, 10, [{ l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }], '', 0],
    ['GRN022', 'Barley (Jau)', 'jau jav satu barley', 'grains', 'kg', 90, 110, 5, 15, V.flour, '', 0],
    ['GRN023', 'Foxtail Millet (Rala)', 'rala kangni navane kakum foxtail millet', 'grains', 'kg', 120, 140, 5, 15, V.flour, '', 0],
    ['GRN024', 'Corn Flakes', 'corn flakes cornflakes breakfast cereal', 'grains', 'pack', 180, 210, 5, 25, [{ l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 0],
    ['GRN025', 'Pasta (Penne & Fusilli)', 'pasta penne fusilli macaroni', 'grains', 'pack', 120, 140, 5, 25, [{ l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 0],

    ['DAL001', 'Toor / Arhar Dal', 'tuvar arhar pigeon pea dal', 'dals', 'kg', 137, 165, 5, 80, V.half, '', 1],
    ['DAL002', 'Urad Dal', 'udad black gram dal', 'dals', 'kg', 127, 150, 5, 55, V.half, '', 0],
    ['DAL003', 'Moong Dal', 'mung green gram dal', 'dals', 'kg', 116, 140, 5, 60, V.half, '', 0],
    ['DAL004', 'Chana Dal', 'gram dal harbhara', 'dals', 'kg', 96, 115, 5, 70, V.half, '', 0],
    ['DAL005', 'Masoor Dal', 'red lentil dal', 'dals', 'kg', 91, 110, 5, 65, V.half, '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices; kala chana, green moong and chawli follow the daily mandi update */
    ['DAL006', 'Kabuli Chana', 'kabuli chana chhole chole white chickpeas', 'dals', 'kg', 140, 170, 5, 40, V.half, '', 0],
    ['DAL007', 'Kala Chana', 'kala chana harbhara brown black chickpeas', 'dals', 'kg', 90, 110, 5, 40, V.half, '', 0],
    ['DAL008', 'Rajma', 'rajma kidney beans', 'dals', 'kg', 150, 180, 5, 30, V.half, '', 1],
    ['DAL009', 'Green Moong (Whole)', 'moong mung sabut whole green gram', 'dals', 'kg', 120, 140, 5, 30, V.half, '', 0],
    ['DAL010', 'Matki (Moth Beans)', 'matki math moth beans misal', 'dals', 'kg', 130, 155, 5, 30, V.half, '', 0],
    ['DAL011', 'Chawli (Black-eyed Peas)', 'chawli chavli lobia black eyed peas cowpea', 'dals', 'kg', 120, 140, 5, 25, V.half, '', 0],
    ['DAL012', 'Kulith (Horse Gram)', 'kulith kulthi hulga horse gram', 'dals', 'kg', 110, 130, 5, 20, V.half, '', 0],
    ['DAL013', 'Val (Field Beans)', 'val pavta dalimbi field beans lablab', 'dals', 'kg', 160, 190, 5, 20, V.half, '', 0],
    ['DAL014', 'Dried Green Peas (Hirwa Vatana)', 'vatana vatane matar hirwa dried green peas', 'dals', 'kg', 90, 110, 5, 30, V.half, '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices; whole urad and soybean follow the daily mandi update */
    ['DAL015', 'Whole Urad (Sabut Urad)', 'sabut urad akkha udid whole black gram', 'dals', 'kg', 150, 175, 5, 20, V.half, '', 0],
    ['DAL016', 'Soybean', 'soyabean soybean soya', 'dals', 'kg', 70, 85, 5, 20, V.half, '', 0],
    ['DAL017', 'Dried Yellow Peas (Pivla Vatana)', 'pivla vatana safed matar ragda yellow peas', 'dals', 'kg', 90, 110, 5, 25, V.half, '', 0],

    ['OIL001', 'Sunflower Oil', 'refined tel sunflower oil', 'oils', 'L', 191, 215, 5, 60, V.oil, '', 1],
    ['OIL002', 'Kachi Ghani Mustard Oil', 'sarson tel mohri oil', 'oils', 'L', 225, 250, 5, 40, V.oil, '', 0],
    ['OIL003', 'Groundnut Oil', 'moongphali shengdana tel peanut oil', 'oils', 'L', 213, 240, 5, 35, V.oil, '', 0],
    ['OIL004', 'Soybean Oil', 'soya tel oil', 'oils', 'L', 170, 190, 5, 45, V.oil, '', 0],
    ['OIL005', 'Pure Desi Ghee', 'ghee tup cow ghee', 'oils', 'jar', 365, 410, 5, 30, [{ l: '500 ml', m: 1 }, { l: '1 L', m: 2, d: 2 }], '', 1],
    /* added 19 Dec 2026 at typical Pune shop prices (branded goods: not on the daily mandi update) */
    ['OIL006', 'Coconut Oil', 'nariyal tel khobrel khobarel coconut oil', 'oils', 'L', 420, 460, 5, 25, [{ l: '500 ml', m: 0.5 }, { l: '1 L', m: 1 }], '', 0],
    ['OIL007', 'Sesame (Til) Oil', 'til tel teel gingelly sesame oil', 'oils', 'L', 320, 360, 5, 20, [{ l: '500 ml', m: 0.5 }, { l: '1 L', m: 1 }], '', 0],
    ['OIL008', 'Rice Bran Oil', 'rice bran oil', 'oils', 'L', 180, 200, 5, 40, V.oil, '', 0],
    ['OIL009', 'Extra Virgin Olive Oil', 'olive oil jaitun', 'oils', 'L', 1100, 1250, 5, 15, [{ l: '250 ml', m: 0.25 }, { l: '500 ml', m: 0.5 }, { l: '1 L', m: 1 }], '', 0],
    ['OIL010', 'Safflower (Kardai) Oil', 'kardai kardi kusum safflower oil', 'oils', 'L', 260, 290, 5, 20, V.oil, '', 0],
    ['OIL011', 'Corn Oil', 'makka makai corn oil', 'oils', 'L', 220, 250, 5, 20, V.oil, '', 0],
    ['OIL012', 'Buffalo Ghee', 'ghee tup bhains mhais buffalo ghee', 'oils', 'jar', 340, 380, 5, 20, [{ l: '500 ml', m: 1 }, { l: '1 L', m: 2, d: 2 }], '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices */
    ['OIL013', 'Almond Oil', 'badam tel badam oil almond oil', 'oils', 'pack', 180, 220, 5, 15, [{ l: '100 ml', m: 1 }, { l: '200 ml', m: 2, d: 5 }], '', 0],
    ['OIL014', 'Cottonseed Oil', 'sarki tel kapashi cottonseed oil', 'oils', 'L', 150, 170, 5, 30, V.oil, '', 0],

    ['DRY001', 'Fresh Full-Cream Milk', 'doodh dudh milk', 'dairy', 'L', 62, 66, 0, 80, [{ l: '500 ml', m: 0.5 }, { l: '1 L', m: 1 }], '1563636619-e9143da7973b', 1],
    ['DRY002', 'Fresh Paneer', 'paneer cottage cheese', 'dairy', 'pack', 90, 100, 0, 25, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }], '', 1],
    ['DRY003', 'Curd / Dahi', 'dahi yogurt curd', 'dairy', 'pack', 45, 50, 5, 30, [{ l: '400 g', m: 1 }, { l: '800 g', m: 2, d: 3 }], '1488477181946-6428a0291777', 0],
    ['DRY004', 'Salted Butter', 'makhan butter', 'dairy', 'pack', 60, 62, 5, 40, [{ l: '100 g', m: 1 }, { l: '500 g', m: 5, d: 5 }], '1589985270826-4b7bb135bc9d', 0],
    ['DRY005', 'Whole Wheat Bread', 'bread atta brown bread', 'dairy', 'pc', 45, 50, 0, 7, [{ l: '400 g loaf', m: 1 }], '1509440159596-0249088772ff', 0],
    /* added 18 Dec 2026 at typical Pune shop prices (not traded in mandis, so set by hand) */
    ['DRY006', 'Buttermilk (Chaas)', 'chaas chhaas taak mattha buttermilk', 'dairy', 'pack', 15, 16, 5, 40, [{ l: '500 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRY007', 'Lassi', 'lassi', 'dairy', 'pack', 20, 22, 5, 40, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRY008', 'Cheese Slices', 'cheese slice', 'dairy', 'pack', 140, 150, 5, 25, [{ l: '200 g (10 slices)', m: 1 }], '', 0],
    ['DRY009', 'Mozzarella Cheese', 'mozzarella pizza cheese', 'dairy', 'pack', 105, 115, 5, 20, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }], '', 0],
    ['DRY010', 'Fresh Cream', 'malai fresh cream', 'dairy', 'pack', 64, 68, 5, 20, [{ l: '250 ml', m: 1 }], '', 0],
    ['DRY011', 'Shrikhand (Elaichi)', 'shrikhand elaichi sweet mithai', 'sweets', 'pack', 120, 130, 5, 15, [{ l: '250 g', m: 0.5 }, { l: '500 g', m: 1 }], '', 0],
    ['DRY012', 'Khoa (Mawa)', 'khoa khoya mawa', 'dairy', 'pack', 95, 110, 5, 10, [{ l: '250 g', m: 1 }, { l: '500 g', m: 2, d: 3 }], '', 0],
    ['DRY013', 'Badam Milk', 'badam kesar flavoured milk', 'dairy', 'pack', 30, 35, 5, 30, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRY014', 'Farm Eggs', 'anda ande egg eggs', 'dairy', 'dozen', 90, 102, 0, 40, [{ l: '6 eggs', m: 0.5 }, { l: '12 eggs', m: 1 }, { l: '30 eggs (tray)', m: 2.5, d: 4 }], '', 1],
    ['DRY015', 'Ladi Pav', 'pav pao ladi pav bun', 'dairy', 'pack', 30, 35, 0, 30, [{ l: '6 pav', m: 1 }, { l: '12 pav', m: 2, d: 3 }], '', 0],
    ['DRY016', 'Toast Rusk', 'rusk toast tost', 'dairy', 'pack', 55, 60, 5, 30, [{ l: '300 g', m: 1 }, { l: '600 g', m: 2, d: 3 }], '', 0],
    ['DRY017', 'Nankhatai', 'nankhatai nan khatai cookies', 'dairy', 'pack', 60, 70, 5, 25, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }], '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices */
    ['DRY018', 'Plum Cake', 'plum cake fruit cake christmas cake', 'dairy', 'pack', 200, 240, 5, 20, [{ l: '400 g', m: 1 }, { l: '800 g', m: 2, d: 4 }], '', 1],
    ['DRY019', 'Milk Powder', 'milk powder doodh powder dudh bhukti', 'dairy', 'pack', 230, 260, 5, 20, [{ l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 0],
    ['DRY020', 'Burger Buns', 'burger bun buns sesame bun', 'dairy', 'pack', 40, 45, 0, 25, [{ l: '4 buns', m: 1 }, { l: '8 buns', m: 2, d: 3 }], '', 0],
    ['DRY021', 'Sweetened Condensed Milk', 'condensed milk milkmaid mithai doodh', 'dairy', 'pack', 140, 160, 5, 20, [{ l: '400 g', m: 1 }, { l: '800 g', m: 2, d: 3 }], '', 0],
    ['DRY022', 'Ice Cream Tub', 'ice cream icecream vanilla chocolate', 'dairy', 'pack', 160, 190, 5, 15, [{ l: 'Vanilla, 500 ml', m: 1 }, { l: 'Chocolate, 500 ml', m: 1 }, { l: 'Vanilla, 1 L', m: 2, d: 5 }], '', 1],

    ['SPC001', 'Refined Sugar', 'cheeni sakhar shakkar sugar', 'spices', 'kg', 61, 70, 5, 100, [{ l: '500 g', m: 0.5 }, { l: '1 kg', m: 1 }, { l: '5 kg', m: 5, d: 3 }], '', 0],
    ['SPC002', 'Iodised Salt', 'namak mith salt', 'spices', 'pack', 23, 28, 0, 90, [{ l: '1 kg', m: 1 }], '', 0],
    ['SPC003', 'Organic Jaggery (Gur)', 'gur gul jaggery', 'spices', 'kg', 68, 85, 0, 40, V.flour, '', 0],
    ['SPC004', 'Loose Assam Tea', 'chai patti tea', 'spices', 'pack', 140, 175, 5, 35, [{ l: '250 g', m: 0.5 }, { l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 1],
    ['SPC005', 'Turmeric Powder', 'haldi halad turmeric', 'spices', 'pack', 65, 80, 5, 45, [{ l: '100 g', m: 0.5 }, { l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SPC006', 'Cumin Seeds (Jeera)', 'jeera jira cumin', 'spices', 'pack', 55, 70, 5, 4, [{ l: '100 g', m: 1 }, { l: '250 g', m: 2.5, d: 4 }], '1596040033229-a9821ebd058d', 0],
    ['SPC007', 'Packaged Drinking Water', 'paani pani jal bottle mineral water bisleri', 'drinks', 'pc', 20, 20, 5, 100, [{ l: '500 ml', m: 0.5 }, { l: '1 L bottle', m: 1 }, { l: 'Pack of 12 (1 L)', m: 12, d: 10 }], '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices; pepper, mustard, cinnamon, methi and tamarind follow the daily mandi update */
    ['SPC008', 'Red Chilli Powder (Lal Mirchi)', 'lal mirchi mirchi powder tikhat chilli', 'spices', 'pack', 70, 85, 5, 45, [{ l: '100 g', m: 0.5 }, { l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SPC009', 'Coriander Powder (Dhania)', 'dhania dhane powder coriander', 'spices', 'pack', 55, 65, 5, 45, [{ l: '100 g', m: 0.5 }, { l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SPC010', 'Garam Masala', 'garam masala spice mix', 'spices', 'pack', 75, 90, 5, 35, [{ l: '50 g', m: 0.5 }, { l: '100 g', m: 1 }, { l: '200 g', m: 2, d: 4 }], '', 0],
    ['SPC011', 'Black Pepper (Kali Mirch)', 'kali mirch miri black pepper', 'spices', 'kg', 1000, 1200, 5, 10, SP, '', 0],
    ['SPC012', 'Mustard Seeds (Rai)', 'rai mohri sarson mustard', 'spices', 'kg', 160, 190, 5, 15, SEED, '', 0],
    ['SPC013', 'Cloves (Lavang)', 'lavang laung cloves', 'spices', 'kg', 1400, 1700, 5, 5, SP, '', 0],
    ['SPC014', 'Green Cardamom (Elaichi)', 'elaichi velchi cardamom', 'spices', 'kg', 3000, 3500, 5, 5, SP, '', 0],
    ['SPC015', 'Cinnamon (Dalchini)', 'dalchini cinnamon', 'spices', 'kg', 600, 720, 5, 8, SP, '', 0],
    ['SPC016', 'Ajwain (Carom Seeds)', 'ajwain ova owa carom', 'spices', 'kg', 300, 360, 5, 8, SEED, '', 0],
    ['SPC017', 'Methi Seeds (Fenugreek)', 'methi dana fenugreek seeds', 'spices', 'kg', 160, 190, 5, 10, SEED, '', 0],
    ['SPC018', 'Tamarind (Chinch)', 'chinch imli tamarind', 'spices', 'kg', 200, 240, 5, 20, V.flour, '', 0],
    ['SPC019', 'Pink Rock Salt (Sendha Namak)', 'sendha namak saindhav mith rock salt pink himalayan', 'spices', 'pack', 60, 75, 0, 30, [{ l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 3 }], '', 0],
    ['SPC020', 'Instant Coffee', 'coffee instant', 'spices', 'pack', 180, 210, 18, 25, [{ l: '50 g', m: 1 }, { l: '100 g', m: 2, d: 3 }, { l: '200 g', m: 4, d: 5 }], '', 0],
    ['SPC021', 'Green Tea (Loose Leaf)', 'green tea chai patti', 'spices', 'pack', 180, 220, 5, 20, [{ l: '100 g', m: 1 }, { l: '250 g', m: 2.5, d: 5 }], '', 0],
    ['SPC022', 'Kokum (Amsul)', 'kokum amsul solkadhi', 'spices', 'kg', 400, 480, 5, 10, SEED, '', 0],
    ['SPC023', 'Pure Honey', 'shahad madh honey', 'spices', 'pack', 250, 300, 5, 25, [{ l: '250 g', m: 0.5 }, { l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 1],
    /* added 19 Dec 2026 at typical Pune shop prices; sesame follows the daily mandi update */
    ['SPC024', 'Bay Leaf (Tamalpatra)', 'tamalpatra tej patta tejpatta bay leaf', 'spices', 'kg', 300, 360, 5, 8, SP, '', 0],
    ['SPC025', 'Star Anise (Badiyan)', 'badiyan chakri phool chakra phool star anise', 'spices', 'kg', 1200, 1450, 5, 5, SP, '', 0],
    ['SPC026', 'Fennel Seeds (Saunf)', 'saunf badishep sounf fennel', 'spices', 'kg', 250, 300, 5, 15, SEED, '', 0],
    ['SPC027', 'Nutmeg (Jaiphal)', 'jaiphal jayphal nutmeg', 'spices', 'kg', 1200, 1500, 5, 4, [{ l: '25 g', m: 0.025 }, { l: '50 g', m: 0.05 }, { l: '100 g', m: 0.1 }], '', 0],
    ['SPC028', 'Black Cardamom (Badi Elaichi)', 'badi elaichi masala velchi moti elaichi black cardamom', 'spices', 'kg', 2000, 2400, 5, 4, SP, '', 0],
    ['SPC029', 'Saffron (Kesar)', 'kesar keshar zafran saffron', 'spices', 'pack', 350, 400, 5, 10, [{ l: '1 g', m: 1 }, { l: '2 g', m: 2, d: 3 }], '', 0],
    ['SPC030', 'Sesame Seeds (Til)', 'til teel safed til sesame seeds', 'spices', 'kg', 220, 260, 5, 15, SEED, '', 0],
    ['SPC031', 'Poppy Seeds (Khus Khus)', 'khus khus khaskhas posto poppy seeds', 'spices', 'kg', 1800, 2200, 5, 5, SP, '', 0],
    ['SPC032', 'Hing (Asafoetida)', 'hing heeng asafoetida', 'spices', 'pack', 60, 75, 5, 25, [{ l: '50 g', m: 1 }, { l: '100 g', m: 2, d: 3 }], '', 0],

    ['SNK001', 'Cream & Digestive Biscuits', 'biscuit cookies', 'snacks', 'pack', 35, 40, 5, 120, [{ l: '1 pack', m: 1 }, { l: 'Pack of 3', m: 3, d: 5 }], '1558961363-fa8fdf82db35', 0],
    ['SNK002', 'Instant Noodles (Pack of 4)', 'noodles maggi', 'snacks', 'pack', 60, 64, 5, 70, [{ l: 'Pack of 4', m: 1 }, { l: 'Pack of 8', m: 2, d: 4 }], '', 1],
    ['SNK003', 'Detergent Powder', 'washing powder surf detergent', 'snacks', 'pack', 115, 135, 18, 50, [{ l: '1 kg', m: 1 }, { l: '3 kg', m: 3, d: 6 }], '', 0],
    ['SNK004', 'Dishwash Gel', 'bartan dishwash liquid gel', 'snacks', 'pack', 105, 125, 18, 38, [{ l: '500 ml', m: 1 }, { l: '1 L', m: 2, d: 5 }], '', 0],
    ['SNK005', 'Bath Soap (Pack of 4)', 'sabun soap', 'snacks', 'pack', 145, 180, 5, 55, [{ l: 'Pack of 4', m: 1 }], '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices: 11 snacks, then 12 household essentials */
    ['SNK006', 'Salted Potato Chips', 'chips wafers batata wafer aloo chips', 'snacks', 'pack', 50, 60, 5, 60, [{ l: '150 g', m: 1 }, { l: '300 g', m: 2, d: 3 }], '', 1],
    ['SNK007', 'Kerala Banana Chips', 'kele chips banana wafers nendran upperi', 'snacks', 'pack', 80, 95, 5, 40, [{ l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SNK008', 'Aloo Bhujia', 'bhujia sev namkeen farsan', 'snacks', 'pack', 55, 65, 5, 50, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }, { l: '1 kg', m: 5, d: 6 }], '', 0],
    ['SNK009', 'Chakli', 'chakli chakri murukku farsan', 'snacks', 'pack', 70, 85, 5, 30, [{ l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SNK010', 'Salted Roasted Peanuts', 'shengdana moongphali khare dane roasted peanuts', 'snacks', 'pack', 50, 60, 5, 40, [{ l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SNK011', 'Methi Khakhra', 'khakhra khakra methi', 'snacks', 'pack', 70, 80, 0, 30, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }], '', 0],
    ['SNK012', 'Peanut Chikki', 'chikki gud shengdana groundnut bar sweet mithai', 'sweets', 'pack', 60, 70, 5, 35, [{ l: '100 g', m: 0.5 }, { l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 5 }], '', 0],
    ['SNK013', 'Roasted Makhana', 'makhana phool makhana fox nuts lotus seeds', 'snacks', 'pack', 120, 150, 5, 25, [{ l: '100 g', m: 1 }, { l: '250 g', m: 2.5, d: 5 }], '', 0],
    ['SNK014', 'Udid Papad', 'papad papadum udad urad', 'snacks', 'pack', 60, 70, 0, 40, [{ l: '200 g', m: 1 }, { l: '400 g', m: 2, d: 3 }], '', 0],
    ['SNK015', 'Mango Pickle (Aam Lonche)', 'aam achar lonche loncha mango pickle', 'snacks', 'jar', 150, 180, 5, 25, [{ l: '250 g', m: 0.5 }, { l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 0],
    ['SNK016', 'Tomato Ketchup', 'ketchup tomato sauce', 'snacks', 'pack', 110, 130, 5, 30, [{ l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 0],
    ['SNK017', 'Toothpaste', 'toothpaste manjan dant', 'snacks', 'pack', 95, 110, 5, 40, [{ l: '150 g', m: 1 }, { l: 'Pack of 2 (150 g)', m: 2, d: 5 }], '', 0],
    ['SNK018', 'Toothbrush (Pack of 3)', 'toothbrush dant brush', 'snacks', 'pack', 90, 120, 5, 30, [{ l: 'Pack of 3', m: 1 }], '', 0],
    ['SNK019', 'Shampoo Sachets (Strip of 16)', 'shampoo sachet', 'snacks', 'pack', 32, 32, 5, 60, [{ l: 'Strip of 16', m: 1 }, { l: '2 strips', m: 2 }], '', 0],
    ['SNK020', 'Dettol Liquid Handwash', 'hand wash handwash liquid soap dettol haath dhone ka sabun', 'snacks', 'pack', 99, 115, 18, 30, [{ l: '200 ml', m: 1 }, { l: '750 ml refill', m: 3, d: 10 }], '', 0],
    ['SNK021', 'Agarbatti (Incense Sticks)', 'agarbatti udbatti incense sticks', 'snacks', 'pack', 50, 60, 5, 50, [{ l: '1 pack', m: 1 }, { l: 'Pack of 3', m: 3, d: 5 }], '', 0],
    ['SNK022', 'White Candles', 'mombatti menbatti candle', 'snacks', 'pack', 60, 70, 5, 30, [{ l: 'Pack of 6', m: 1 }, { l: 'Pack of 12', m: 2, d: 5 }], '', 0],
    ['SNK023', 'Garbage Bags (Medium)', 'garbage bags kachra thaili dustbin bags', 'snacks', 'pack', 90, 110, 18, 40, [{ l: '30 bags', m: 1 }, { l: '90 bags', m: 3, d: 6 }], '', 0],
    ['SNK024', 'Dishwashing Brush', 'bartan brush dish scrub brush', 'snacks', 'pc', 80, 99, 18, 20, [{ l: '1 pc', m: 1 }], '', 0],
    ['SNK025', 'Phool Jhadu (Grass Broom)', 'jhadu jhaadu kharata phool jhadu broom', 'snacks', 'pc', 120, 150, 5, 20, [{ l: '1 pc', m: 1 }], '', 0],
    ['SNK026', 'Toilet Tissue Rolls', 'toilet paper tissue roll', 'snacks', 'pack', 120, 150, 18, 30, [{ l: 'Pack of 4', m: 1 }, { l: 'Pack of 10', m: 2.5, d: 8 }], '', 0],
    ['SNK027', 'Mosquito Coils', 'machhar coil mosquito coil', 'snacks', 'pack', 50, 55, 18, 40, [{ l: 'Pack of 10', m: 1 }], '', 0],
    ['SNK028', 'Harpic Power Plus Toilet Cleaner', 'toilet cleaner harpic toilet saaf bathroom cleaner', 'snacks', 'pack', 99, 115, 18, 30, [{ l: '500 ml', m: 1 }, { l: '1 L', m: 2, d: 5 }], '', 0],
    /* added 19 Dec 2026 at typical Pune shop prices */
    ['SNK029', 'Safety Matches (10 Boxes)', 'machis maachis kaadi peti matchbox matches', 'snacks', 'pack', 20, 20, 5, 60, [{ l: '10 boxes', m: 1 }, { l: '20 boxes', m: 2 }], '', 0],
    ['SNK030', 'Aluminium Foil', 'aluminium aluminum foil silver paper wrap', 'snacks', 'pack', 99, 120, 18, 30, [{ l: '9 m roll', m: 1 }, { l: '18 m roll', m: 2, d: 5 }, { l: '72 m roll', m: 8, d: 12 }], '', 0],
    ['SNK031', 'Chocolate Bar', 'chocolate choco milk dark chocolate', 'snacks', 'pack', 100, 120, 5, 40, [{ l: '50 g', m: 0.5 }, { l: '100 g', m: 1 }, { l: 'Pack of 3 (100 g)', m: 3, d: 5 }], '', 1],
    /* added 19 Dec 2026 at typical Pune shop prices */
    ['SNK032', 'Strawberry Jam', 'jam strawberry jam fruit jam', 'snacks', 'jar', 160, 190, 5, 25, [{ l: '200 g', m: 0.4 }, { l: '500 g', m: 1 }], '', 0],
    ['SNK033', 'Peanut Butter', 'peanut butter shengdana butter', 'snacks', 'jar', 220, 260, 5, 20, [{ l: '500 g', m: 1 }, { l: '1 kg', m: 2, d: 4 }], '', 0],
    ['SNK034', 'Soan Papdi', 'soan papdi son papdi patisa sweets mithai', 'sweets', 'pack', 80, 95, 5, 30, [{ l: '250 g', m: 1 }, { l: '500 g', m: 2, d: 3 }], '', 0],
    /* Drinks & Beverages, added 19 Dec 2026 at typical Pune shop prices. GST from 22 Sep 2025: fruit-juice, milk and
       plant-milk drinks 5%; soft drinks and other sweetened, flavoured or caffeinated drinks 40%; plain soda water 5% */
    // Indian drinks
    ['DRK001', 'Jaljeera (Ready to Drink)', 'jaljeera jal jeera jaljira zeera pani cumin drink', 'drinks', 'pack', 25, 30, 40, 40, [{ l: '250 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK002', 'Aam Panna', 'aam panna kairi panha panhe raw mango drink', 'drinks', 'pack', 30, 35, 5, 40, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK003', 'Kokum Sharbat (Syrup)', 'kokum kokam sharbat amrut sol syrup', 'drinks', 'pack', 160, 200, 5, 25, [{ l: '750 ml', m: 1 }, { l: '2 × 750 ml', m: 2, d: 5 }], '', 1],
    ['DRK004', 'Rose Milk', 'rose milk gulab doodh flavoured milk', 'drinks', 'pack', 30, 35, 5, 30, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK005', 'Thandai', 'thandai thandaai holi badam kesar drink', 'drinks', 'pack', 40, 45, 5, 30, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK006', 'Fresh Sugarcane Juice', 'ganne ka ras oos ras usacha ras sugarcane juice', 'drinks', 'pack', 50, 60, 5, 20, [{ l: '500 ml', m: 1 }, { l: '1 L', m: 2, d: 5 }], '', 0],
    ['DRK007', 'Sol Kadhi', 'sol kadhi solkadhi kokum coconut milk drink', 'drinks', 'pack', 60, 70, 5, 20, [{ l: '500 ml', m: 1 }], '', 0],
    ['DRK008', 'Goli Soda (Lemon)', 'goli soda banta kanche wali soda masala soda lemon soda', 'drinks', 'pc', 20, 20, 40, 48, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK009', 'Nimbu Pani (Lemonade)', 'nimbu pani limbu sarbat shikanji lemonade lemon juice', 'drinks', 'pack', 25, 30, 5, 40, [{ l: '250 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK010', 'Jigarthanda', 'jigarthanda jigar thanda madurai milk drink', 'drinks', 'pack', 50, 60, 5, 20, [{ l: '200 ml', m: 1 }], '', 0],
    ['DRK011', 'Soda Water', 'soda water club soda sparkling carbonated water', 'drinks', 'pc', 20, 20, 5, 60, [{ l: '750 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    // fruit juices
    ['DRK012', 'Mango Drink', 'mango drink aam ras mango juice', 'drinks', 'L', 95, 110, 5, 40, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }, { l: '2 L', m: 2, d: 8 }], '', 1],
    ['DRK013', 'Orange Juice', 'orange juice santra mosambi juice', 'drinks', 'L', 120, 130, 5, 30, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    ['DRK014', 'Apple Juice', 'apple juice seb ka juice', 'drinks', 'L', 125, 140, 5, 30, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    ['DRK015', 'Mixed Fruit Juice', 'mixed fruit juice fruit punch', 'drinks', 'L', 110, 120, 5, 30, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    ['DRK016', 'Pomegranate Juice', 'pomegranate juice anar dalimb juice', 'drinks', 'L', 150, 170, 5, 25, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    ['DRK017', 'Pineapple Juice', 'pineapple juice ananas juice', 'drinks', 'L', 115, 130, 5, 25, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    // international drinks
    ['DRK018', 'Cola Soft Drink', 'cola cold drink soft drink thanda', 'drinks', 'pc', 40, 40, 40, 60, [{ l: '750 ml', m: 1 }, { l: '2.25 L', m: 2.5 }], '', 1],
    ['DRK019', 'Tonic Water', 'tonic water quinine mixer', 'drinks', 'pc', 55, 60, 40, 24, [{ l: '300 ml', m: 1 }, { l: 'Pack of 4', m: 4, d: 5 }], '', 0],
    ['DRK020', 'Ginger Ale', 'ginger ale adrak soda mixer', 'drinks', 'pc', 55, 60, 40, 24, [{ l: '300 ml', m: 1 }, { l: 'Pack of 4', m: 4, d: 5 }], '', 0],
    ['DRK021', 'Lemon Iced Tea', 'iced tea ice tea lemon tea cold tea', 'drinks', 'pack', 45, 50, 40, 30, [{ l: '350 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK022', 'Cold Coffee', 'cold coffee iced coffee cold brew frappe', 'drinks', 'pack', 45, 50, 5, 30, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    ['DRK023', 'Almond Milk', 'almond milk badam milk vegan plant milk dairy free', 'drinks', 'L', 260, 299, 5, 20, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    ['DRK024', 'Oat Milk', 'oat milk oats milk vegan plant milk dairy free', 'drinks', 'L', 250, 290, 5, 20, [{ l: '200 ml', m: 0.2 }, { l: '1 L', m: 1 }], '', 0],
    ['DRK025', 'Matcha Green Tea Powder', 'matcha green tea powder japanese tea', 'drinks', 'pack', 450, 550, 5, 15, [{ l: '30 g', m: 1 }, { l: '100 g', m: 3, d: 8 }], '', 0],
    ['DRK026', 'Hot Chocolate Mix', 'hot chocolate cocoa drink mix drinking chocolate', 'drinks', 'pack', 240, 275, 5, 20, [{ l: '200 g', m: 1 }, { l: '500 g', m: 2.5, d: 6 }], '', 0],
    ['DRK027', 'Chocolate Milk', 'chocolate milk choco milk flavoured milk shake', 'drinks', 'pack', 35, 40, 5, 40, [{ l: '200 ml', m: 1 }, { l: 'Pack of 6', m: 6, d: 5 }], '', 0],
    /* ---- Sweets & Mithai: priced per kg (typical Pune sweet-shop rates, Dec 2026), sold by the box; GST 5% ---- */
    // dry sweets: kaju, ladoos, barfis
    ['SWT001', 'Kaju Katli', 'kaju katli kaju barfi cashew burfi kaju katri mithai', 'sweets', 'kg', 1200, 1400, 5, 20, SW, '', 1],
    ['SWT002', 'Motichoor Ladoo', 'motichoor ladoo laddu motichur boondi ladu mithai', 'sweets', 'kg', 520, 600, 5, 25, SW, '', 1],
    ['SWT003', 'Besan Ladoo', 'besan ladoo laddu besan ladu gram flour mithai', 'sweets', 'kg', 560, 640, 5, 20, SW, '', 0],
    ['SWT004', 'Boondi Ladoo', 'boondi ladoo laddu bundi ladu prasad mithai', 'sweets', 'kg', 440, 500, 5, 20, SW, '', 0],
    ['SWT005', 'Dry Fruit Ladoo', 'dry fruit ladoo laddu dink ladoo khajur dates no sugar mithai', 'sweets', 'kg', 1200, 1350, 5, 12, SW, '', 0],
    ['SWT006', 'Mysore Pak', 'mysore pak mysorepak ghee besan sweet mithai', 'sweets', 'kg', 760, 850, 5, 15, SW, '', 0],
    ['SWT007', 'Anjeer Barfi', 'anjeer barfi anjir burfi fig roll dry fruit mithai', 'sweets', 'kg', 1500, 1700, 5, 12, SW, '', 0],
    ['SWT008', 'Kaju Pista Roll', 'kaju pista roll cashew pistachio roll mithai', 'sweets', 'kg', 1600, 1800, 5, 12, SW, '', 0],
    ['SWT009', 'Coconut Barfi', 'coconut barfi nariyal burfi naral vadi mithai', 'sweets', 'kg', 520, 600, 5, 15, SW, '', 0],
    ['SWT010', 'Mango Barfi', 'mango barfi amba barfi aam burfi mithai', 'sweets', 'kg', 900, 1000, 5, 12, SW, '', 0],
    ['SWT011', 'Agra Petha', 'agra petha petha ash gourd sweet angoori petha mithai', 'sweets', 'kg', 320, 360, 5, 20, SW, '', 0],
    ['SWT012', 'Karanji (Gujiya)', 'karanji gujiya gujia ghughra nevri diwali faral mithai', 'sweets', 'kg', 600, 680, 5, 15, SW, '', 0],
    ['SWT013', 'Balushahi', 'balushahi badusha khurmi mithai', 'sweets', 'kg', 480, 540, 5, 15, SW, '', 0],
    // milk sweets (mawa / khoa and chhena): keep refrigerated
    ['SWT014', 'Kandi Pedha', 'kandi pedha peda pera mawa pedha satara mithai', 'sweets', 'kg', 640, 720, 5, 20, SW, '', 1],
    ['SWT015', 'Mawa Modak', 'mawa modak khoa modak ganpati ukadiche mithai', 'sweets', 'kg', 1100, 1250, 5, 15, SW, '', 0],
    ['SWT016', 'Mawa Barfi', 'mawa barfi khoa burfi milk barfi plain barfi mithai', 'sweets', 'kg', 640, 720, 5, 15, SW, '', 0],
    ['SWT017', 'Milk Cake', 'milk cake alwar kalakand ajmeri mithai', 'sweets', 'kg', 680, 760, 5, 15, SW, '', 0],
    ['SWT018', 'Kalakand', 'kalakand kalakhand milk sweet mithai', 'sweets', 'kg', 680, 760, 5, 15, SW, '', 0],
    ['SWT019', 'Gulab Jamun', 'gulab jamun gulabjamun kala jamun mithai', 'sweets', 'kg', 440, 500, 5, 20, SW, '', 1],
    ['SWT020', 'Rasgulla', 'rasgulla rasgola roshogolla bengali sweet mithai', 'sweets', 'kg', 400, 460, 5, 20, SW, '', 0],
    ['SWT021', 'Rasmalai', 'rasmalai ras malai bengali sweet mithai', 'sweets', 'kg', 720, 800, 5, 15, SW, '', 0],
    ['SWT022', 'Cham Cham', 'cham cham chomchom bengali sweet mithai', 'sweets', 'kg', 520, 600, 5, 15, SW, '', 0],
    ['SWT023', 'Sandesh', 'sandesh sondesh bengali sweet chhena mithai', 'sweets', 'kg', 640, 720, 5, 15, SW, '', 0],
    ['SWT024', 'Gajar Halwa', 'gajar halwa gajar ka halwa carrot halwa winter mithai', 'sweets', 'kg', 560, 640, 5, 15, SW, '', 1],
    // fresh, fried sweets: best the same day
    ['SWT025', 'Jalebi', 'jalebi jilebi jalabi garam jalebi mithai', 'sweets', 'kg', 400, 450, 5, 15, SW, '', 1],
    ['SWT026', 'Imarti', 'imarti amriti jangiri mithai', 'sweets', 'kg', 480, 540, 5, 15, SW, '', 0],
    ['SWT027', 'Puran Poli', 'puran poli puranpoli holige obbattu sweet roti', 'sweets', 'pc', 40, 45, 5, 40, [{ l: '1 pc', m: 1 }, { l: 'Pack of 4', m: 4, d: 5 }], '', 0]
  ];

  const PHOTO_V = { SWT015: 8, SWT016: 8 };   // photos replaced after release: a new tag so browsers don't show the cached old picture
  AD.SEED_PRODUCTS = RAW.map((r, i) => ({
    id: 'p-' + r[0].toLowerCase(), sku: r[0], name: r[1], alt: r[2], cat: r[3], unit: r[4],
    price: r[5], mrp: r[6], gst: r[7], stock: r[8], variants: r[9].map(v => Object.assign({}, v)),
    img: PHOTOS.includes(r[0]) ? 'img/' + r[0] + '.jpg?v=' + (PHOTO_V[r[0]] || 6) : '', featured: !!r[11], order: i
  }));
  /* sweets: how long they keep and how to store them (shown in the product details); all vegetarian */
  const KEEP = {
    dry: ['10–15 days', 'Airtight box in a cool, dry place'],
    milk: ['2–3 days', 'Keep refrigerated; bring to room temperature before serving'],
    syrup: ['4–5 days', 'Keep refrigerated in its syrup'],
    fresh: ['Best the same day', 'Eat fresh; warm briefly before serving']
  };
  const SWEET = {
    SWT001: ['dry', 'Thin diamonds of ground cashew and sugar, finished with edible silver leaf.', 'Cashew, sugar, ghee, edible silver leaf'],
    SWT002: ['dry', 'Fine boondi pearls fried in ghee, soaked in syrup and rolled into soft ladoos.', 'Gram flour, sugar, ghee, cardamom, melon seeds'],
    SWT003: ['dry', 'Roasted gram flour and ghee ladoos with cardamom.', 'Gram flour, ghee, sugar, cardamom, cashew'],
    SWT004: ['dry', 'Crunchy boondi ladoos, the classic temple prasad.', 'Gram flour, sugar, ghee, cardamom'],
    SWT005: ['dry', 'Dates, figs and nuts pressed into ladoos, with no added sugar.', 'Dates, figs, almonds, cashew, pistachio, ghee'],
    SWT006: ['dry', 'Rich, melt-in-the-mouth gram flour and ghee sweet from Mysuru.', 'Gram flour, ghee, sugar'],
    SWT007: ['dry', 'Figs and dry fruit rolled into barfi, with no added sugar.', 'Figs, cashew, almonds, pistachio, ghee'],
    SWT008: ['dry', 'Cashew paste rolled around a pistachio filling.', 'Cashew, pistachio, sugar, ghee, edible silver leaf'],
    SWT009: ['dry', 'Fresh coconut and milk barfi, lightly flavoured with cardamom.', 'Coconut, sugar, milk, cardamom'],
    SWT010: ['dry', 'Barfi made with Alphonso mango pulp.', 'Mango pulp, milk solids, sugar, ghee'],
    SWT011: ['dry', 'Translucent ash-gourd sweet from Agra.', 'Ash gourd (petha), sugar'],
    SWT012: ['dry', 'Crisp pastry half-moons stuffed with coconut, dry fruit and sugar: a Diwali faral favourite.', 'Wheat flour, coconut, sugar, poppy seeds, dry fruit, ghee'],
    SWT013: ['dry', 'Flaky fried dough glazed in sugar syrup.', 'Wheat flour, ghee, sugar, curd'],
    SWT014: ['milk', 'Brown, slow-cooked mawa pedha from Satara.', 'Milk solids (mawa), sugar, cardamom'],
    SWT015: ['milk', 'Mawa modak shaped like Ganpati’s favourite dumpling.', 'Milk solids (mawa), sugar, cardamom, saffron'],
    SWT016: ['milk', 'Plain mawa barfi topped with pistachio.', 'Milk solids (mawa), sugar, pistachio, cardamom'],
    SWT017: ['milk', 'Grainy, caramelised milk sweet with a golden centre.', 'Milk, sugar, ghee'],
    SWT018: ['milk', 'Soft, moist sweet of fresh chhena and milk.', 'Milk, chhena, sugar, cardamom'],
    SWT019: ['syrup', 'Soft khoa dumplings fried golden and soaked in rose-cardamom syrup.', 'Milk solids (khoa), flour, sugar, ghee, cardamom'],
    SWT020: ['syrup', 'Spongy chhena balls in light sugar syrup.', 'Chhena (cottage cheese), sugar'],
    SWT021: ['milk', 'Chhena discs soaked in saffron and cardamom flavoured milk.', 'Chhena, milk, sugar, saffron, pistachio'],
    SWT022: ['syrup', 'Oval chhena sweets rolled in mawa.', 'Chhena, sugar, milk solids (mawa)'],
    SWT023: ['milk', 'Delicate Bengali sweet of fresh chhena and sugar.', 'Chhena, sugar, cardamom'],
    SWT024: ['milk', 'Winter favourite: red carrots slow-cooked in milk and ghee.', 'Carrot, milk, sugar, ghee, mawa, dry fruit'],
    SWT025: ['fresh', 'Crisp spirals fried to order and dipped in saffron syrup.', 'Maida, curd, sugar, ghee, saffron'],
    SWT026: ['fresh', 'Urad dal flowers fried and soaked in syrup.', 'Urad dal, sugar, ghee, saffron'],
    SWT027: ['fresh', 'Maharashtrian flatbread stuffed with sweet chana dal and jaggery.', 'Wheat flour, chana dal, jaggery, cardamom, nutmeg, ghee']
  };
  AD.SEED_PRODUCTS.forEach(p => {
    const s = SWEET[p.sku]; if (!s) return;
    p.info = { about: s[1], ingredients: s[2], shelf: KEEP[s[0]][0], storage: KEEP[s[0]][1], origin: 'India', food: 'veg' };
  });
  AD.CATALOG_VERSION = 26;   // 26: Anjeer Barfi photo · 25: the shop's own Mawa Modak and Mawa Barfi photos · 24: sweets photos corrected (new Kandi Pedha, Mawa Modak and Mawa Barfi photos) · 23: Sweets & Mithai section (27 sweets; shrikhand, chikki and soan papdi move there) · 22: hand wash becomes Dettol with the shop's photo (the separate SNK035 is removed) · 21: Harpic name · 20: new toilet cleaner photo · 19: Drinks & Beverages section (water moves there) · 4: the shop's own photos · 5: drinking water · 6: 23 more vegetables · 7: their photos · 8: 10 more fruits · 9: 12 dairy & bakery · 10: 7 oils & ghee · 11: 14 atta, rice & grains · 12: 9 dals & pulses · 13: 16 spices, sugar & beverages · 14: 23 snacks & household essentials · 15: groundnut oil photo · 16: matches, aluminium foil & chocolate · 17: 39 more across every category · 18: condensed milk, ice cream & hing
  AD.SEED_ADDED = { SPC007: 5 };   // products added to the catalogue later: SKU -> version, so older browsers get them too
  for (let i = 11; i <= 33; i++) AD.SEED_ADDED['VEG0' + i] = 6;   // 6: VEG011–VEG033
  for (let i = 5; i <= 14; i++) AD.SEED_ADDED['FRT' + String(i).padStart(3, '0')] = 8;   // 8: FRT005–FRT014
  for (let i = 6; i <= 17; i++) AD.SEED_ADDED['DRY' + String(i).padStart(3, '0')] = 9;   // 9: DRY006–DRY017
  for (let i = 6; i <= 12; i++) AD.SEED_ADDED['OIL' + String(i).padStart(3, '0')] = 10;   // 10: OIL006–OIL012
  for (let i = 7; i <= 20; i++) AD.SEED_ADDED['GRN' + String(i).padStart(3, '0')] = 11;   // 11: GRN007–GRN020
  for (let i = 6; i <= 14; i++) AD.SEED_ADDED['DAL' + String(i).padStart(3, '0')] = 12;   // 12: DAL006–DAL014
  for (let i = 8; i <= 23; i++) AD.SEED_ADDED['SPC' + String(i).padStart(3, '0')] = 13;   // 13: SPC008–SPC023
  for (let i = 6; i <= 28; i++) AD.SEED_ADDED['SNK' + String(i).padStart(3, '0')] = 14;   // 14: SNK006–SNK028
  for (let i = 29; i <= 31; i++) AD.SEED_ADDED['SNK0' + i] = 16;   // 16: SNK029–SNK031
  ['VEG034', 'VEG035', 'VEG036', 'VEG037', 'VEG038', 'VEG039', 'VEG040', 'VEG041', 'FRT015', 'FRT016', 'FRT017', 'FRT018', 'FRT019', 'FRT020', 'FRT021',
    'GRN021', 'GRN022', 'GRN023', 'GRN024', 'GRN025', 'DAL015', 'DAL016', 'DAL017', 'OIL013', 'OIL014', 'DRY018', 'DRY019', 'DRY020',
    'SPC024', 'SPC025', 'SPC026', 'SPC027', 'SPC028', 'SPC029', 'SPC030', 'SPC031', 'SNK032', 'SNK033', 'SNK034'].forEach(s => { AD.SEED_ADDED[s] = 17; });   // 17: 39 more across every category
  ['DRY021', 'DRY022', 'SPC032'].forEach(s => { AD.SEED_ADDED[s] = 18; });   // 18: condensed milk, ice cream & hing
  for (let i = 1; i <= 27; i++) AD.SEED_ADDED['DRK' + String(i).padStart(3, '0')] = 19;   // 19: DRK001–DRK027
  for (let i = 1; i <= 27; i++) AD.SEED_ADDED['SWT' + String(i).padStart(3, '0')] = 23;   // 23: SWT001–SWT027

  AD.HERO_IMG = HERO_PHOTO;

  /* Demo mode's placeholder payment details. Deliberately not real: "@example" is no bank's UPI handle, so a UPI app
     refuses to pay it, and "TEST" bank codes don't exist. Every screen that shows them also says TEST. */
  AD.DEMO_PAY = {
    upiId: 'demo.test@example', upiName: 'ApnaDukan DEMO (TEST)',
    bank: 'Demo Bank (TEST)', holder: 'ApnaDukan Demo Account (TEST)', account: '0000 0000 0000 (TEST)', ifsc: 'TEST0000000'
  };
  /* home banner themes (js/season.js): greeting, and where the second button goes */
  AD.THEMES = [
    { id: 'auto', name: 'Automatic (by date)' }, { id: 'none', name: 'No theme' },
    { id: 'sankranti', name: 'Makar Sankranti: kites', greet: 'Happy Makar Sankranti', cta: 'Festival sweets', cat: 'sweets' },
    { id: 'holi', name: 'Holi: colours', greet: 'Happy Holi', cta: 'Festival sweets', cat: 'sweets' },
    { id: 'ganpati', name: 'Ganpati: modaks', greet: 'Ganpati Bappa Morya', cta: 'Modak & sweets', cat: 'sweets' },
    { id: 'diwali', name: 'Diwali: diyas', greet: 'Happy Diwali', cta: 'Diwali sweets', cat: 'sweets' },
    { id: 'rain', name: 'Monsoon: rain', greet: 'Rainy days, hot chai and pakoda', cta: 'Chai & coffee', cat: 'spices' }
  ];
  AD.DEFAULT_SETTINGS = {
    theme: 'auto',                // home banner theme: an id from AD.THEMES
    autoSend: true,               // email + SMS each bill to the customer automatically (live mode + netlify/functions/send-bill.mjs)
    shopName: 'ApnaDukan',
    tagline: 'Taaza rashan, bharosemand daam',
    address: 'Shop 4, Shivaji Market Road, Camp',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    phone: '+91 98765 43210',
    gstin: '27ABCDE1234F1Z5',
    hours: '7:00 am – 10:00 pm, all days',
    openTime: '07:00',        // the delivery clock runs only while the shop is open (Indian time): an order placed after
    closeTime: '22:00',       // closing starts its 20 minutes at the next opening. Leave either empty = open day and night
    etaMins: 20,              // everywhere in the shop's city: each order leaves from the warehouse nearest to the customer
    /* warehouses, one per line: name and pincode (js/hubs.js). These 51 reach every Pune area we have a position for in 15 minutes at the estimated
       riding speed. They are planned places: Shop settings must list the ones that really exist. */
    hubs: ['Camp 411001', 'Khadki 411003', 'Deccan Gymkhana 411004', 'Yerawada 411006', 'Aundh 411007', 'Pashan 411008', 'Dapodi 411012',
      'Pimpri Colony 411017', 'Pimpri 411018', 'Bavdhan 411021', 'Ramtekdi 411022', 'Shivane 411023', 'Khadakwasla 411024', 'Donje 411025',
      'Bhosari MIDC 411026', 'Pune Airport 411032', 'Thergaon 411033', 'Akurdi 411035', 'Mundhwa 411036', 'Bibwewadi 411037', 'Kothrud 411038',
      'Bhosari 411039', 'Wanowrie 411040', 'Baner 411045', 'Karve Nagar 411052', 'Undri 411060', 'Chikhali 411062',
      'Dehu Road 412101', 'Moshi 412105', 'Wagholi 412207', 'Manjari 412307', 'Phursungi 412308',
      'Koregaon Park 411001', 'Alandi 412105', 'Wakad 411057', 'Gokhalenagar 411016', 'Jambhe 411033',
      'Yamunanagar 411044', 'Hinjewadi 411057', 'Mohamadwadi 411060', 'Vadki 412308', 'Charholi 412105',
      'Dhanori 411015', 'Kesnand 412207', 'Sus 411021', 'Khanapur Haveli 411025', 'T.V. Nagar 411037',
      'Dhayari 411041', 'Talwade 411062', 'Marunji 411057', 'Salumbre 412101'].join('\n'),
    freeAbove: 499,
    deliveryFee: 30,
    stateEta: '1–2 days',     // rest of the shop's state
    stateFee: 49,
    stateFreeAbove: 999,
    indiaEta: '3–6 days',     // every other state and UT
    indiaFee: 99,
    indiaFreeAbove: 1999,
    perishLocal: true,        // vegetables go only to the shop's own city
    upiId: 'ApnaDukan@okaxis', // the shop's UPI ID for online payment at checkout; empty = pay at the door only
    marketPrices: true,       // follow the daily mandi rates for loose items (js/mandi.js)
    upiName: '',              // name shown in the customer's UPI app (defaults to the shop name)
    demoDaily: true,          // while demo mode is on: a few TEST orders every day (js/demo.js)
    demoMode: false,          // demo mode: TEST banner, placeholder payment details, every new bill/order stamped TEST (demo: true)
    lateFreeMins: 30,         // a city order that takes longer than this is free (nothing collected, refund if billed); 0 = off
    lateFreeMax: 600,         // ...free up to this many rupees (delivery charge included); the customer pays the rest. 0 = no limit
    lowStock: 10,
    stockDays: 3,       // also warn when an item will run out within this many days at its recent selling speed (0 = off)
    reorderDays: 7,     // the reorder list suggests enough for this many days of sales
    printFmt: 'thermal',
    footerNote: 'Thank you for shopping with us! Please check your items before leaving the counter.'
  };

  /* ---------- pan-India delivery ----------
     India Post pincodes: the first two digits identify the postal circle (state),
     a few three-digit prefixes are carved out for smaller states and UTs. */
  AD.PERISHABLE = ['veg'];   // fruits and dairy ship all over India
  const PIN2 = {};
  const span = (a, b, st) => { for (let i = a; i <= b; i++) PIN2[i] = st; };
  span(11, 11, 'Delhi'); span(12, 13, 'Haryana'); span(14, 16, 'Punjab'); span(17, 17, 'Himachal Pradesh'); span(18, 19, 'Jammu & Kashmir');
  span(20, 28, 'Uttar Pradesh'); span(30, 34, 'Rajasthan'); span(36, 39, 'Gujarat'); span(40, 44, 'Maharashtra');
  span(45, 48, 'Madhya Pradesh'); span(49, 49, 'Chhattisgarh'); span(50, 50, 'Telangana'); span(51, 53, 'Andhra Pradesh');
  span(56, 59, 'Karnataka'); span(60, 64, 'Tamil Nadu'); span(67, 69, 'Kerala'); span(70, 74, 'West Bengal');
  span(75, 77, 'Odisha'); span(78, 78, 'Assam'); span(80, 85, 'Bihar');
  /* longer prefixes win: 3- to 6-digit carve-outs for the smaller states and union territories */
  const PINX = {
    16000: 'Chandigarh', 16001: 'Chandigarh', 16002: 'Chandigarh', 16003: 'Chandigarh', 194: 'Ladakh',
    /* Uttarakhand shares the 24x/26x series with western UP: only these blocks are in Uttarakhand */
    2460: 'Uttarakhand', 2461: 'Uttarakhand', 2462: 'Uttarakhand', 2463: 'Uttarakhand', 2464: 'Uttarakhand', 2476: 'Uttarakhand', 2447: 'Uttarakhand',
    248: 'Uttarakhand', 249: 'Uttarakhand', 2625: 'Uttarakhand', 263: 'Uttarakhand',
    39621: 'Dadra & Nagar Haveli and Daman & Diu', 39622: 'Dadra & Nagar Haveli and Daman & Diu', 39623: 'Dadra & Nagar Haveli and Daman & Diu',
    39624: 'Dadra & Nagar Haveli and Daman & Diu', 362520: 'Dadra & Nagar Haveli and Daman & Diu',
    403: 'Goa', 6050: 'Puducherry', 6096: 'Puducherry', 673310: 'Puducherry', 533464: 'Puducherry', 68255: 'Lakshadweep',
    737: 'Sikkim', 744: 'Andaman & Nicobar Islands', 790: 'Arunachal Pradesh', 791: 'Arunachal Pradesh', 792: 'Arunachal Pradesh',
    793: 'Meghalaya', 794: 'Meghalaya', 795: 'Manipur', 796: 'Mizoram', 797: 'Nagaland', 798: 'Nagaland', 799: 'Tripura'
  };
  [814, 815, 816, 822, 825, 826, 827, 828, 829, 831, 832, 833, 834, 835].forEach(p => { PINX[p] = 'Jharkhand'; });

  AD.STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
  AD.UTS = ['Andaman & Nicobar Islands', 'Chandigarh', 'Dadra & Nagar Haveli and Daman & Diu', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];

  AD.pinState = pin => {
    pin = String(pin || '');
    if (!/^[1-8]\d{5}$/.test(pin)) return '';
    for (let n = 6; n >= 3; n--) { const st = PINX[pin.slice(0, n)]; if (st) return st; }
    return PIN2[pin.slice(0, 2)] || '';
  };
  AD.isUT = st => AD.UTS.includes(st);

  /* main cities of every state / UT with the first 3 digits of their pincodes (used to pre-select the city) */
  const CITY_RAW = {
    'Andhra Pradesh': 'Visakhapatnam 530|Vijayawada 520|Guntur 522|Nellore 524|Tirupati 517|Kurnool 518|Rajahmundry 533|Kakinada 533|Anantapur 515|Kadapa 516|Ongole 523|Eluru 534|Srikakulam 532|Vizianagaram 535|Chittoor 517|Machilipatnam 521|Tenali 522|Hindupur 515',
    'Arunachal Pradesh': 'Itanagar 791|Naharlagun 791|Pasighat 791|Ziro 791|Tezu 792|Bomdila 790|Tawang 790',
    'Assam': 'Guwahati 781|Dibrugarh 786|Silchar 788|Jorhat 785|Tezpur 784|Nagaon 782|Tinsukia 786|Bongaigaon 783|Dhubri 783|Goalpara 783|Karimganj 788|North Lakhimpur 787|Sivasagar 785|Golaghat 785|Diphu 782',
    'Bihar': 'Patna 800|Gaya 823|Bhagalpur 812|Muzaffarpur 842|Darbhanga 846|Purnia 854|Arrah 802|Begusarai 851|Katihar 854|Munger 811|Chhapra 841|Sasaram 821|Hajipur 844|Bettiah 845|Motihari 845|Saharsa 852|Sitamarhi 843|Buxar 802|Nalanda 803',
    'Chhattisgarh': 'Raipur 492|Bhilai 490|Bilaspur 495|Korba 495|Durg 491|Rajnandgaon 491|Jagdalpur 494|Ambikapur 497|Raigarh 496|Dhamtari 493|Mahasamund 493|Kanker 494',
    'Goa': 'Panaji 403|Margao 403|Vasco da Gama 403|Mapusa 403|Ponda 403|Bicholim 403|Quepem 403|Canacona 403',
    'Gujarat': 'Ahmedabad 380|Surat 395|Vadodara 390|Rajkot 360|Gandhinagar 382|Bhavnagar 364|Jamnagar 361|Junagadh 362|Anand 388|Valsad 396|Vapi 396|Navsari 396|Bharuch 392|Ankleshwar 393|Nadiad 387|Mehsana 384|Morbi 363|Surendranagar 363|Gandhidham 370|Bhuj 370|Porbandar 360|Palanpur 385|Godhra 389|Amreli 365',
    'Haryana': 'Gurugram 122|Faridabad 121|Panipat 132|Karnal 132|Ambala 133|Hisar 125|Sirsa 125|Rohtak 124|Sonipat 131|Panchkula 134|Yamunanagar 135|Kurukshetra 136|Rewari 123|Bhiwani 127|Jind 126|Kaithal 136|Palwal 121|Bahadurgarh 124',
    'Himachal Pradesh': 'Shimla 171|Solan 173|Baddi 173|Mandi 175|Manali 175|Kullu 175|Dharamshala 176|Chamba 176|Hamirpur 177|Una 174|Bilaspur 174|Nahan 173|Palampur 176',
    'Jharkhand': 'Ranchi 834|Jamshedpur 831|Dhanbad 826|Bokaro 827|Deoghar 814|Dumka 814|Hazaribagh 825|Giridih 815|Ramgarh 829|Medininagar 822|Chaibasa 833|Phusro 829',
    'Karnataka': 'Bengaluru 560|Mysuru 570|Mangaluru 575|Hubballi 580|Dharwad 580|Belagavi 590|Kalaburagi 585|Bidar 585|Davanagere 577|Shivamogga 577|Chitradurga 577|Ballari 583|Hosapete 583|Tumakuru 572|Udupi 576|Hassan 573|Vijayapura 586|Raichur 584|Mandya 571|Chikkamagaluru 577|Kolar 563|Karwar 581|Bagalkot 587|Madikeri 571',
    'Kerala': 'Thiruvananthapuram 695|Kochi 682|Kozhikode 673|Thrissur 680|Kollam 691|Kannur 670|Kottayam 686|Palakkad 678|Alappuzha 688|Malappuram 676|Kasaragod 671|Pathanamthitta 689|Thodupuzha 685|Kalpetta 673|Guruvayur 680',
    'Madhya Pradesh': 'Indore 452|Bhopal 462|Jabalpur 482|Gwalior 474|Ujjain 456|Sagar 470|Rewa 486|Satna 485|Ratlam 457|Dewas 455|Khandwa 450|Burhanpur 450|Chhindwara 480|Katni 483|Singrauli 486|Vidisha 464|Mandsaur 458|Neemuch 458|Shivpuri 473|Hoshangabad (Narmadapuram) 461|Morena 476|Chhatarpur 471',
    'Maharashtra': 'Pune 411|Pimpri-Chinchwad 411|Mumbai 400|Thane 400|Navi Mumbai 400|Kalyan 421|Bhiwandi 421|Vasai-Virar 401|Panvel 410|Lonavala 410|Alibag 402|Nagpur 440|Wardha 442|Chandrapur 442|Nashik 422|Malegaon 423|Chhatrapati Sambhajinagar 431|Nanded 431|Jalna 431|Solapur 413|Latur 413|Baramati 413|Kolhapur 416|Sangli 416|Satara 415|Ratnagiri 415|Amravati 444|Akola 444|Ahilyanagar 414|Jalgaon 425|Dhule 424|Yavatmal 445|Gondia 441|Parbhani 431',
    'Manipur': 'Imphal 795|Thoubal 795|Churachandpur 795|Bishnupur 795|Ukhrul 795',
    'Meghalaya': 'Shillong 793|Jowai 793|Nongstoin 793|Tura 794|Williamnagar 794',
    'Mizoram': 'Aizawl 796|Lunglei 796|Champhai 796|Kolasib 796|Serchhip 796',
    'Nagaland': 'Kohima 797|Dimapur 797|Wokha 797|Mokokchung 798|Tuensang 798|Mon 798',
    'Odisha': 'Bhubaneswar 751|Cuttack 753|Puri 752|Rourkela 769|Sambalpur 768|Jharsuguda 768|Berhampur 760|Balasore 756|Bhadrak 756|Baripada 757|Angul 759|Jeypore 764|Koraput 764|Kendrapara 754|Bargarh 768',
    'Punjab': 'Ludhiana 141|Amritsar 143|Jalandhar 144|Kapurthala 144|Phagwara 144|Patiala 147|Bathinda 151|Mohali 160|Pathankot 145|Hoshiarpur 146|Moga 142|Firozpur 152|Rupnagar 140|Sangrur 148|Barnala 148|Fazilka 152|Muktsar 152',
    'Rajasthan': 'Jaipur 302|Jodhpur 342|Udaipur 313|Kota 324|Ajmer 305|Bikaner 334|Alwar 301|Bhilwara 311|Sikar 332|Sri Ganganagar 335|Bharatpur 321|Pali 306|Chittorgarh 312|Jaisalmer 345|Barmer 344|Mount Abu 307|Tonk 304|Jhunjhunu 333|Churu 331|Banswara 327',
    'Sikkim': 'Gangtok 737|Namchi 737|Gyalshing 737|Mangan 737|Rangpo 737|Singtam 737',
    'Tamil Nadu': 'Chennai 600|Coimbatore 641|Tiruppur 641|Madurai 625|Tiruchirappalli 620|Salem 636|Tirunelveli 627|Vellore 632|Erode 638|Thoothukudi 628|Kanchipuram 631|Thanjavur 613|Dindigul 624|Nagercoil 629|Karur 639|Hosur 635|Ooty 643|Cuddalore 607|Kumbakonam 612|Namakkal 637|Sivakasi 626|Pollachi 642',
    'Telangana': 'Hyderabad 500|Secunderabad 500|Warangal 506|Nizamabad 503|Karimnagar 505|Ramagundam 505|Khammam 507|Mahbubnagar 509|Nalgonda 508|Adilabad 504|Siddipet 502|Sangareddy 502|Suryapet 508|Mancherial 504',
    'Tripura': 'Agartala 799|Udaipur 799|Dharmanagar 799|Kailashahar 799|Belonia 799',
    'Uttar Pradesh': 'Lucknow 226|Kanpur 208|Ghaziabad 201|Noida 201|Greater Noida 201|Agra 282|Firozabad 283|Varanasi 221|Prayagraj 211|Meerut 250|Bareilly 243|Aligarh 202|Gorakhpur 273|Moradabad 244|Rampur 244|Mathura 281|Jhansi 284|Ayodhya 224|Saharanpur 247|Muzaffarnagar 251|Shahjahanpur 242|Bijnor 246|Pilibhit 262|Etawah 206|Mirzapur 231|Sultanpur 228',
    'Uttarakhand': 'Dehradun 248|Mussoorie 248|Haridwar 249|Rishikesh 249|Roorkee 2476|Haldwani 263|Nainital 263|Rudrapur 263|Almora 263|Kashipur 2447|Pauri 2460|Kotdwar 2461|Pithoragarh 2625',
    'West Bengal': 'Kolkata 700|Howrah 711|Durgapur 713|Asansol 713|Bardhaman 713|Siliguri 734|Darjeeling 734|Kharagpur 721|Haldia 721|Malda 732|Krishnanagar 741|Jalpaiguri 735|Cooch Behar 736|Bankura 722|Barasat 700|Purulia 723',
    'Andaman & Nicobar Islands': 'Port Blair 744|Havelock (Swaraj Dweep) 744|Car Nicobar 744',
    'Chandigarh': 'Chandigarh 160',
    'Dadra & Nagar Haveli and Daman & Diu': 'Silvassa 396|Daman 396|Diu 362',
    'Delhi': 'New Delhi 110|Delhi 110',
    'Jammu & Kashmir': 'Srinagar 190|Jammu 180|Anantnag 192|Pulwama 192|Baramulla 193|Sopore 193|Udhampur 182|Kathua 184|Rajouri 185|Poonch 185',
    'Ladakh': 'Leh 194|Kargil 194',
    'Lakshadweep': 'Kavaratti 682|Agatti 682|Minicoy 682',
    'Puducherry': 'Puducherry 605|Karaikal 609|Mahe 673|Yanam 533'
  };
  AD.CITIES = {};
  Object.keys(CITY_RAW).forEach(st => { AD.CITIES[st] = CITY_RAW[st].split('|').map(x => { const i = x.lastIndexOf(' '); return { name: x.slice(0, i), pre: x.slice(i + 1) }; }); });
  /* shared <option> builders for the state + city dropdowns (storefront checkout and POS) */
  const escO = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  AD.isOtherCity = (st, city) => !!(st && city && !(AD.CITIES[st] || []).some(c => c.name === city));
  AD.stateOptions = sel => {
    const o = n => '<option' + (n === sel ? ' selected' : '') + '>' + escO(n) + '</option>';
    return '<option value="">Select state</option><optgroup label="States">' + AD.STATES.map(o).join('') + '</optgroup>' +
      '<optgroup label="Union territories">' + AD.UTS.map(o).join('') + '</optgroup>';
  };
  AD.cityOptions = (st, sel) => {
    if (!st) return '<option value="">Select a state first</option>';
    return '<option value="">Select city</option>' + (AD.CITIES[st] || []).slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => '<option' + (c.name === sel ? ' selected' : '') + '>' + escO(c.name) + '</option>').join('') +
      '<option value="__other"' + (AD.isOtherCity(st, sel) ? ' selected' : '') + '>Other city / town…</option>';
  };
  /* best-guess city for a pincode: longest matching prefix wins; among equals, the first (largest) city listed */
  AD.pinCity = pin => {
    const st = AD.pinState(pin); if (!st) return '';
    const exact = AD.PIN_CITY && AD.PIN_CITY[String(pin)];
    if (exact && (AD.CITIES[st] || []).some(c => c.name === exact)) return exact;
    let best = null;
    (AD.CITIES[st] || []).forEach(x => { if (String(pin).startsWith(x.pre) && (!best || x.pre.length > best.pre.length)) best = x; });
    return best ? best.name : '';
  };
  /* ---------- areas / localities of the larger cities, each with its own pincode ----------
     Cities without a list here get a free-text "area / locality" box instead. */
  const DELHI_AREAS = 'Connaught Place 110001|Chandni Chowk 110006|Karol Bagh 110005|Paharganj 110055|Model Town 110009|Rajouri Garden 110027|Janakpuri 110058|Dwarka 110075|Rohini 110085|Pitampura 110034|Shahdara 110032|Lajpat Nagar 110024|Defence Colony 110024|Hauz Khas 110016|Saket 110017|Greater Kailash 110048|Vasant Kunj 110070|Mayur Vihar 110091|Preet Vihar 110092|Laxmi Nagar 110092';
  const AREA_RAW = {
    'Pune': 'Camp 411001|Koregaon Park 411001|Shivajinagar 411005|Deccan Gymkhana 411004|Erandwane 411004|Kothrud 411038|Karve Nagar 411052|Warje 411058|Aundh 411007|Baner 411045|Balewadi 411045|Pashan 411021|Bavdhan 411021|Model Colony 411016|Kasba Peth 411011|Sadashiv Peth 411030|Swargate 411042|Bibwewadi 411037|Dhankawadi 411043|Katraj 411046|Sinhagad Road 411041|Kondhwa 411048|NIBM Road 411048|Undri 411060|Wanowrie 411040|Hadapsar 411028|Magarpatta 411013|Viman Nagar 411014|Kharadi 411014|Kalyani Nagar 411006|Yerawada 411006|Vishrantwadi 411015|Dhanori 411015|Lohegaon 411047|Wagholi 412207|Kesnand 412207|Manjari 412307|Phursungi 412308|Uruli Devachi 412308',
    'Pimpri-Chinchwad': 'Pimpri 411018|Chinchwad 411019|Akurdi 411035|Nigdi 411044|Bhosari 411039|Pimple Saudagar 411027|Wakad 411057|Hinjewadi 411057|Ravet 412101|Kiwale 412101|Dehu Road 412101|Moshi 412105|Charholi 412105|Alandi 412105',
    'Mumbai': 'Fort 400001|Marine Lines 400002|Colaba 400005|Grant Road 400007|Lower Parel 400013|Dadar 400014|Worli 400018|Matunga 400019|Churchgate 400020|Sion 400022|Prabhadevi 400025|Byculla 400027|Bandra 400050|Khar 400052|Santacruz 400054|Vile Parle 400057|Andheri West 400058|Andheri East 400069|Jogeshwari 400060|Goregaon 400063|Malad 400064|Kandivali 400067|Dahisar 400068|Borivali 400092|Kurla 400070|Chembur 400071|Powai 400076|Ghatkopar 400077|Bhandup 400078|Mulund 400080|Vikhroli 400083',
    'Thane': 'Thane West 400601|Thane East 400603|Kalwa 400605|Kolshet 400607|Ghodbunder Road 400615',
    'Navi Mumbai': 'Ghansoli 400701|Vashi 400703|Sanpada 400705|Nerul 400706|Airoli 400708|Koparkhairane 400709|CBD Belapur 400614|Kharghar 410210',
    'Nagpur': 'Civil Lines 440001|Sadar 440001|Wardhaman Nagar 440008|Dharampeth 440010|Sitabuldi 440012|Manish Nagar 440015|Hingna 440016|Pratap Nagar 440022',
    'New Delhi': DELHI_AREAS, 'Delhi': DELHI_AREAS,
    'Gurugram': 'Sector 14 122001|South City 122001|DLF Phase 1 122002|MG Road 122002|Golf Course Road 122002|Sushant Lok 122009|Udyog Vihar 122016|Palam Vihar 122017|Sohna Road 122018',
    'Noida': 'Sector 18 201301|Sector 15 201301|Sector 50 201301|Sector 137 201305|Sector 62 201309',
    'Bengaluru': 'MG Road 560001|Malleshwaram 560003|Basavanagudi 560004|Rajajinagar 560010|Yeshwanthpur 560022|Hebbal 560024|RT Nagar 560032|Koramangala 560034|Sarjapur Road 560035|Marathahalli 560037|Indiranagar 560038|Vijayanagar 560040|Jayanagar 560041|Hennur 560043|Banashankari 560050|Kengeri 560060|Yelahanka 560064|Whitefield 560066|BTM Layout 560076|JP Nagar 560078|Electronic City 560100|HSR Layout 560102|Bellandur 560103',
    'Chennai': 'George Town 600001|Mylapore 600004|Egmore 600008|Royapettah 600014|T Nagar 600017|Adyar 600020|Kodambakkam 600024|Vadapalani 600026|Guindy 600032|Nungambakkam 600034|Anna Nagar 600040|Thiruvanmiyur 600041|Velachery 600042|Chromepet 600044|Tambaram 600045|Ambattur 600053|KK Nagar 600078|Ashok Nagar 600083|Besant Nagar 600090|Perungudi 600096|Porur 600116|Sholinganallur 600119',
    'Hyderabad': 'Abids 500001|Charminar 500002|Tolichowki 500008|Begumpet 500016|Ameerpet 500016|Mehdipatnam 500028|Himayatnagar 500029|Gachibowli 500032|Jubilee Hills 500033|Banjara Hills 500034|Uppal 500039|Miyapur 500049|Dilsukhnagar 500060|Kukatpally 500072|LB Nagar 500074|Madhapur 500081|Hitech City 500081|Somajiguda 500082|Kondapur 500084|Manikonda 500089',
    'Secunderabad': 'Secunderabad 500003|Alwal 500010|Bowenpally 500011|Trimulgherry 500015|Tarnaka 500017|Marredpally 500026',
    'Kolkata': 'Shyambazar 700004|Park Street 700016|Ballygunge 700019|Gariahat 700019|Bhowanipore 700025|Alipore 700027|Dum Dum 700028|Jadavpur 700032|Tollygunge 700033|Behala 700034|Esplanade 700069|Garia 700084|Lake Town 700089|Salt Lake 700091|Rajarhat 700135|New Town 700156',
    'Ahmedabad': 'Ellis Bridge 380006|Paldi 380007|Maninagar 380008|Navrangpura 380009|Naranpura 380013|Satellite 380015|Vastrapur 380015|Prahlad Nagar 380015|Vejalpur 380051|Bodakdev 380054|Bopal 380058|Thaltej 380059|Ghatlodia 380061|Chandkheda 382424|Gota 382481',
    'Jaipur': 'C-Scheme 302001|Raja Park 302004|Civil Lines 302006|Sodala 302006|Jhotwara 302012|Bani Park 302016|Malviya Nagar 302017|Jagatpura 302017|Tonk Road 302018|Mansarovar 302020|Vaishali Nagar 302021|Pratap Nagar 302033',
    'Lucknow': 'Hazratganj 226001|Alambagh 226005|Mahanagar 226006|Gomti Nagar 226010|Indira Nagar 226016|Rajajipuram 226017|Aminabad 226018|Jankipuram 226021|Vikas Nagar 226022|Aliganj 226024|Chinhat 226028',
    'Kochi': 'Fort Kochi 682001|Ernakulam 682011|Kaloor 682017|Vyttila 682019|Kadavanthra 682020|Edappally 682024|Palarivattom 682025|Kakkanad 682030',
    'Chandigarh': 'Sector 8 160009|Sector 17 160017|Sector 22 160022|Sector 35 160022'
  };
  AD.AREAS = {};
  Object.keys(AREA_RAW).forEach(c => { AD.AREAS[c] = AREA_RAW[c].split('|').map(x => { const i = x.lastIndexOf(' '); return { name: x.slice(0, i), pin: x.slice(i + 1) }; }); });
  /* exact pincode → city, filled from the area lists (the 3-digit city prefixes are only a fallback guess) */
  AD.PIN_CITY = {};
  const indexPins = () => { AD.PIN_CITY = {}; Object.keys(AD.AREAS).forEach(c => AD.AREAS[c].forEach(a => { if (!AD.PIN_CITY[a.pin]) AD.PIN_CITY[a.pin] = c; })); };
  indexPins();
  /* full place lists for a state (e.g. js/places-mh.js): { town: "pincode:Locality,Locality|pincode:…" }.
     New towns join the state's city list; towns already listed keep their hand-picked areas first. */
  AD.addPlaces = (state, towns) => {
    const list = AD.CITIES[state] || (AD.CITIES[state] = []);
    Object.keys(towns).forEach(town => {
      const areas = AD.AREAS[town] || (AD.AREAS[town] = []), have = new Set(areas.map(a => a.name.toLowerCase()));
      towns[town].split('|').forEach(grp => {
        const i = grp.indexOf(':'), pin = grp.slice(0, i);
        grp.slice(i + 1).split(',').forEach(name => { if (name && !have.has(name.toLowerCase())) { have.add(name.toLowerCase()); areas.push({ name, pin }); } });
      });
      if (!list.some(c => c.name === town)) list.push({ name: town, pre: areas.length ? areas[0].pin.slice(0, 3) : '' });
    });
    indexPins();
  };
  AD.isOtherArea = (city, area) => !!(area && !(AD.AREAS[city] || []).some(a => a.name === area));
  AD.areaOptions = (city, sel) => {
    if (!city) return '<option value="">Select a city first</option>';
    const list = (AD.AREAS[city] || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    const oth = AD.isOtherArea(city, sel) || !list.length;
    return (list.length ? '<option value="">Select area / locality</option>' : '') +
      list.map(a => '<option' + (a.name === sel ? ' selected' : '') + '>' + escO(a.name) + '</option>').join('') +
      '<option value="__other"' + (oth ? ' selected' : '') + '>' + (list.length ? 'Other area / locality…' : 'Type your area / locality…') + '</option>';
  };
  /* area for a pincode inside a city (first listed when several share a pincode) */
  AD.pinArea = (pin, city) => { const a = (AD.AREAS[city] || []).find(x => x.pin === String(pin)); return a ? a.name : ''; };
  /* city + area for a pincode: the customer's saved city first, otherwise any listed city in that state with this exact pincode */
  AD.pinLookup = pin => {
    pin = String(pin || ''); const state = AD.pinState(pin); if (!state) return null;
    const saved = AD.db && AD.db.get('custCity', null), chosen = saved && saved.pin === pin;
    let city = AD.custCityFor(pin), area = chosen && saved.area && saved.city === city ? saved.area : (city ? AD.pinArea(pin, city) : '');
    if (!area && !chosen) {
      const hit = (AD.CITIES[state] || []).find(c => AD.pinArea(pin, c.name));
      if (hit) { city = hit.name; area = AD.pinArea(pin, hit.name); }
    }
    return { state, city, area };
  };
  /* where an order goes: saved fields on newer orders, worked out from the pincode for older ones */
  AD.orderLoc = o => {
    const c = (o && o.customer) || {};
    const pin = c.pincode || ((String(c.address || '').match(/\b[1-8]\d{5}\b/) || [])[0]) || '';
    const state = c.state || AD.pinState(pin), city = c.city || AD.pinCity(pin);
    return { pin, state: state || '', city: city || '', area: c.area || (city ? AD.pinArea(pin, city) : '') || '' };
  };
  /* city for a pincode: the customer's own choice if they picked one for it, otherwise the best guess */
  AD.custCityFor = pin => { const c = AD.db && AD.db.get('custCity', null); return (c && c.pin === String(pin) && c.city) || AD.pinCity(pin); };
  /* when the delivery clock starts for a city order placed at `ms`: null = straight away (the shop is open),
     otherwise the next opening time. Worked out in Indian time, whatever the phone is set to. Same rule in supabase-setup.sql. */
  AD.clockStart = (ms, s) => {
    const mins = t => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
    const op = mins(s.openTime), cl = mins(s.closeTime); if (op == null || cl == null || op >= cl) return null;
    const IST = 330 * 60e3, D = 864e5, t = ms + IST, now = (t % D) / 60e3;
    if (now >= op && now < cl) return null;
    return (Math.floor(t / D) + (now >= cl ? 1 : 0)) * D + op * 60e3 - IST;
  };
  /* "7:15 am", or "7:15 am tomorrow" */
  AD.clockText = (ms, from) => {
    const f = (x, o) => new Date(x).toLocaleString('en-IN', Object.assign({ timeZone: 'Asia/Kolkata' }, o)), day = x => f(x, { dateStyle: 'short' });
    return f(ms, { hour: 'numeric', minute: '2-digit', hour12: true }) + (day(ms) !== day(from || Date.now()) ? ' tomorrow' : '');
  };
  /* parts of a city whose pincodes start differently: Dehu Road / Ravet / Kiwale, Moshi / Charholi / Alandi, Wagholi, Manjari, Phursungi */
  const CITY_EXTRA = { 411: ['412101', '412105', '412207', '412307', '412308'] };
  const cityOf = pin => { pin = String(pin || ''); return Object.keys(CITY_EXTRA).find(c => CITY_EXTRA[c].includes(pin)) || pin.slice(0, 3); };
  AD.sameCity = (a, b) => cityOf(a) === cityOf(b);
  /* villages that share a city pincode but are too far for the city's delivery time (over about 30 minutes from the pincode's
     own warehouse, when the order would be free): they get the rest-of-state time and charge. Other spellings included. */
  const FAR = { 412207: /\b(rahu|ashtapur|dahita?ne|koregaon bh?ivar|telewadi|[vw]ade ?bh?olhai|[vw]alki)\b/i };
  AD.isFarArea = (pin, area) => !!(FAR[pin] && FAR[pin].test(area || ''));
  /* zone for a delivery pincode: local (same city), state, or india; null if not a real pincode.
     area: the locality; left out = the one this customer saved for the pincode */
  AD.deliveryZone = (pin, s, area) => {
    pin = String(pin || ''); s = s || AD.DEFAULT_SETTINGS;
    if (area == null) { const c = AD.db && AD.db.get('custCity', null); area = c && c.pin === pin ? c.area : ''; }
    const state = AD.pinState(pin); if (!state) return null;
    const shopPin = String(s.pincode), shopState = AD.pinState(shopPin) || s.state;
    const zone = AD.sameCity(pin, shopPin) && !AD.isFarArea(pin, area) ? 'local' : state === shopState ? 'state' : 'india';
    const city = AD.custCityFor(pin) || (zone === 'local' ? s.city : '');
    const mins = +s.etaMins || 20, startAt = zone === 'local' ? AD.clockStart(Date.now(), s) : null;
    const z = zone === 'local' ? { mins, startAt, eta: mins + ' mins', etaLong: startAt ? 'by about ' + AD.clockText(startAt + mins * 60e3) : 'in about ' + mins + ' minutes', fee: +s.deliveryFee, freeAbove: +s.freeAbove, label: s.city }
      : zone === 'state' ? { eta: s.stateEta, etaLong: 'in ' + s.stateEta, fee: +s.stateFee, freeAbove: +s.stateFreeAbove, label: 'Across ' + state }
      : { eta: s.indiaEta, etaLong: 'in ' + s.indiaEta, fee: +s.indiaFee, freeAbove: +s.indiaFreeAbove, label: 'All India' };
    return Object.assign(z, { pin, zone, state, city, place: (city ? city + ', ' : '') + state + ', India', inter: state !== shopState, perishOk: zone === 'local' || !s.perishLocal });
  };

  /* A few sample bills and online orders so the dashboard opens mid-use.
     They are tagged demo:true and can be cleared from Shop Settings. */
  AD.buildDemo = function () {
    const P = AD.SEED_PRODUCTS;
    const bySku = s => P.find(p => p.sku === s);
    const line = (sku, vi, qty) => {
      const p = bySku(sku), v = AD.vOf(p, vi);
      return { pid: p.id, vi, sku: p.sku, name: p.name, label: v.l, m: v.m, unit: p.unit, qty, price: AD.vPrice(p, vi), mrp: AD.vMrp(p, vi), gst: p.gst, disc: { type: '%', val: 0 } };
    };
    const now = new Date();
    const at = (daysAgo, h, mi) => {
      const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(h, mi, 0, 0);
      return d > now ? new Date(now.getTime() - 40 * 60000) : d;
    };
    const counters = {};
    const no = (prefix, d) => {
      const y = d.getFullYear(); counters[prefix + y] = (counters[prefix + y] || 0) + 1;
      return prefix + '-' + y + '-' + String(counters[prefix + y]).padStart(4, '0');
    };
    const bills = [
      [6, 10, 15, 'Walk-in Customer', '', [['GRN001', 1, 1], ['DAL001', 1, 2], ['OIL001', 0, 1], ['SPC001', 1, 1]], 'Cash', null],
      [5, 18, 40, 'Sunita Joshi', '9000011223', [['DRY001', 1, 2], ['DRY002', 0, 1], ['DRY005', 0, 1], ['VEG002', 2, 1], ['VEG001', 2, 2]], 'UPI', null],
      [4, 11, 5, 'Walk-in Customer', '', [['GRN002', 1, 1], ['DAL004', 1, 1], ['SPC004', 1, 1], ['SNK001', 1, 1]], 'Cash', { type: '₹', val: 10 }],
      [2, 19, 20, 'Rahul Deshmukh', '9000044556', [['OIL005', 0, 1], ['GRN003', 1, 1], ['DAL002', 1, 1], ['SNK003', 0, 1], ['SNK005', 0, 1]], 'Card', { type: '%', val: 2 }],
      [1, 9, 45, 'Walk-in Customer', '', [['VEG003', 2, 2], ['VEG006', 1, 1], ['FRT001', 1, 1], ['FRT004', 1, 1]], 'UPI', null],
      [0, 9, 30, 'Meera Kulkarni', '9000077889', [['GRN001', 1, 1], ['DAL003', 0, 1], ['SPC002', 0, 1], ['SPC003', 0, 1], ['DRY003', 0, 2]], 'Cash', null]
    ];
    const invoices = bills.map(b => {
      const d = at(b[0], b[1], b[2]);
      const lines = b[5].map(x => line(x[0], x[1], x[2]));
      const bd = b[7] || { type: '%', val: 0 };
      const t = AD.computeBill(lines, bd, 0);
      const tendered = b[6] === 'Cash' ? Math.ceil(t.total / 100) * 100 : t.total;
      return {
        id: AD.uid(), no: no('INV', d), date: d.toISOString(), kind: 'invoice', source: 'POS',
        customer: { name: b[3], phone: b[4], address: '' }, lines, bd, t,
        payment: { mode: b[6], tendered, change: AD.r2(tendered - t.total), ref: '' }, by: 'admin', demo: true
      };
    }).reverse();

    const ords = [
      [55, 'Vikram Shinde', '9000066778', '12 Lakshmi Nagar, near Ganesh Temple, Kasba Peth, Pune, Maharashtra, India – 411011', [['GRN001', 1, 1], ['DAL001', 0, 1], ['OIL002', 0, 1], ['SPC006', 0, 1]], 'COD', 'Packed',
        { pincode: '411011', area: 'Kasba Peth', city: 'Pune', state: 'Maharashtra' }],
      [18, 'Anjali Pawar', '9000033445', 'Flat 302, Sai Residency, Karve Road, Erandwane, Pune, Maharashtra, India – 411004', [['VEG001', 2, 1], ['VEG002', 2, 1], ['DRY001', 1, 2], ['DRY002', 0, 1], ['FRT002', 1, 1]], 'UPI', 'Pending',
        { pincode: '411004', area: 'Erandwane', city: 'Pune', state: 'Maharashtra' }]
    ];
    const orders = ords.map(o => {
      const d = new Date(now.getTime() - o[0] * 60000);
      const lines = o[4].map(x => line(x[0], x[1], x[2]));
      const sub = lines.reduce((s, l) => s + l.price * l.qty, 0);
      const fee = sub >= AD.DEFAULT_SETTINGS.freeAbove ? 0 : AD.DEFAULT_SETTINGS.deliveryFee;
      const hist = [{ s: 'Pending', at: d.getTime() }];
      if (o[6] === 'Packed') hist.push({ s: 'Packed', at: d.getTime() + 12 * 60000 });
      return {
        id: AD.uid(), no: no('ORD', d), date: d.toISOString(), kind: 'order', source: 'Online',
        customer: Object.assign({ name: o[1], phone: o[2], address: o[3] }, o[7] || {}), lines, t: AD.computeBill(lines, null, fee),
        payment: { mode: o[5] }, status: o[6], history: hist, invoiceNo: null, demo: true
      };
    }).reverse();
    return { invoices, orders, counters };
  };
})();
