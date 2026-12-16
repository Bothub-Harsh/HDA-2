'use strict';

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const existingUsers = await queryInterface.sequelize.query(
      `SELECT COUNT(*)::int AS cnt FROM users;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    if (existingUsers[0]?.cnt > 0) {
      return;
    }

    const now = new Date();
    const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

    const adminId = uuidv4();
    const aaravId = uuidv4();
    const priyaId = uuidv4();

    const adminHash = await bcrypt.hash('Admin@1234', 12);
    const customerHash = await bcrypt.hash('Customer@123', 12);

    // 1. Users
    await queryInterface.bulkInsert('users', [
      {
        id: adminId,
        name: 'Harsh Vardhan (Admin)',
        email: 'admin@kova.store',
        password_hash: adminHash,
        role: 'admin',
        phone: '+91 98200 11001',
        is_email_verified: true,
        token_version: 0,
        is_active: true,
        created_at: daysAgo(45),
        updated_at: now,
      },
      {
        id: aaravId,
        name: 'Aarav Mehta',
        email: 'aarav.mehta@example.com',
        password_hash: customerHash,
        role: 'customer',
        phone: '+91 98111 45210',
        is_email_verified: true,
        token_version: 0,
        is_active: true,
        created_at: daysAgo(30),
        updated_at: now,
      },
      {
        id: priyaId,
        name: 'Priya Nair',
        email: 'priya.nair@example.com',
        password_hash: customerHash,
        role: 'customer',
        phone: '+91 99450 88712',
        is_email_verified: true,
        token_version: 0,
        is_active: true,
        created_at: daysAgo(20),
        updated_at: now,
      },
    ]);

    // Carts & Wishlists for seeded customers
    const aaravCartId = uuidv4();
    const priyaCartId = uuidv4();
    await queryInterface.bulkInsert('carts', [
      { id: aaravCartId, user_id: aaravId, created_at: now, updated_at: now },
      { id: priyaCartId, user_id: priyaId, created_at: now, updated_at: now },
    ]);

    const aaravWishlistId = uuidv4();
    const priyaWishlistId = uuidv4();
    await queryInterface.bulkInsert('wishlists', [
      { id: aaravWishlistId, user_id: aaravId, created_at: now, updated_at: now },
      { id: priyaWishlistId, user_id: priyaId, created_at: now, updated_at: now },
    ]);

    // 2. Addresses
    await queryInterface.bulkInsert('addresses', [
      {
        id: uuidv4(),
        user_id: aaravId,
        label: 'Home',
        full_name: 'Aarav Mehta',
        phone: '+91 98111 45210',
        address_line1: '402 Horizon Crest, Bandra West',
        address_line2: 'Near Pali Hill',
        city: 'Mumbai',
        state: 'Maharashtra',
        postal_code: '400050',
        country: 'India',
        is_default: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        user_id: aaravId,
        label: 'Studio Office',
        full_name: 'Aarav Mehta',
        phone: '+91 98111 45210',
        address_line1: 'Level 7, One BKC, Bandra Kurla Complex',
        address_line2: 'Suite 714',
        city: 'Mumbai',
        state: 'Maharashtra',
        postal_code: '400051',
        country: 'India',
        is_default: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        user_id: priyaId,
        label: 'Home',
        full_name: 'Priya Nair',
        phone: '+91 99450 88712',
        address_line1: '18 Indiranagar 12th Main',
        address_line2: 'HAL 2nd Stage',
        city: 'Bengaluru',
        state: 'Karnataka',
        postal_code: '560038',
        country: 'India',
        is_default: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 3. Categories
    const catAudioId = uuidv4();
    const catDeskId = uuidv4();
    const catLightId = uuidv4();
    const catCarryId = uuidv4();
    const catLivingId = uuidv4();

    await queryInterface.bulkInsert('categories', [
      {
        id: catAudioId,
        name: 'Acoustic Audio',
        slug: 'acoustic-audio',
        description: 'Reference studio headphones, machined DACs, and architectural hi-fi speakers.',
        image_key: 'seed/prod-headphones.jpg',
        is_active: true,
        sort_order: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: catDeskId,
        name: 'Deskware & Keyboards',
        slug: 'deskware-keyboards',
        description: 'Tactile mechanical keyboards and CNC aluminum charging architecture.',
        image_key: 'seed/prod-keyboard.jpg',
        is_active: true,
        sort_order: 2,
        created_at: now,
        updated_at: now,
      },
      {
        id: catLightId,
        name: 'Architectural Lighting',
        slug: 'architectural-lighting',
        description: 'Precision task illumination and warm ambient timepieces for focused studios.',
        image_key: 'seed/prod-lamp.jpg',
        is_active: true,
        sort_order: 3,
        created_at: now,
        updated_at: now,
      },
      {
        id: catCarryId,
        name: 'Carry & Leather',
        slug: 'carry-leather',
        description: 'Full-grain vegetable-tanned leather sleeves and everyday workspace carry.',
        image_key: 'seed/prod-folio.jpg',
        is_active: true,
        sort_order: 4,
        created_at: now,
        updated_at: now,
      },
      {
        id: catLivingId,
        name: 'Studio Living',
        slug: 'studio-living',
        description: 'Minimalist ceramic and anodized steel ritual objects for daily craft.',
        image_key: 'seed/prod-kettle.jpg',
        is_active: true,
        sort_order: 5,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 4. Products
    const products = [
      {
        id: uuidv4(),
        category_id: catAudioId,
        name: 'KOVA Reference ANC-01 Headphones',
        slug: 'kova-reference-anc-01-headphones',
        sku: 'KOVA-AUD-001',
        short_description: 'CNC anodized aluminum wireless studio headphones with adaptive noise cancellation.',
        description:
          'Engineered from bead-blasted 6061 aluminum and perforated lambskin ear cushions, the Reference ANC-01 delivers uncolored studio fidelity with 42-hour battery endurance, dual-device multipoint Bluetooth 5.4, and lossless USB-C DAC mode.',
        price: 24999,
        compare_at_price: 29999,
        specifications: JSON.stringify({
          Drivers: '45mm Custom Beryllium Dynamic',
          'Battery Life': '42 Hours (ANC Active)',
          Connectivity: 'Bluetooth 5.4, USB-C Lossless, 3.5mm',
          Materials: 'Anodized Aluminum, Copper Trim, Lambskin',
          Weight: '310g',
        }),
        is_featured: true,
        is_trending: true,
        is_bestseller: true,
        is_active: true,
        avg_rating: 4.9,
        review_count: 2,
        sold_count: 48,
        stock: 24,
        images: [
          { key: 'seed/prod-headphones.jpg', primary: true },
          { key: 'seed/promo-dusk.jpg', primary: false },
          { key: 'seed/hero-banner.jpg', primary: false },
        ],
      },
      {
        id: uuidv4(),
        category_id: catAudioId,
        name: 'KOVA Monolith Hi-Fi Smart Speaker',
        slug: 'kova-monolith-hifi-smart-speaker',
        sku: 'KOVA-AUD-002',
        short_description: 'Machined acoustic speaker with woven merino grille and knurled aluminum dial.',
        description:
          'Inspired by classic German industrial acoustics, the Monolith Speaker houses a custom 4-inch long-throw woofer and silk-dome tweeter inside a rigid aluminum chassis. Features AirPlay 2, Spotify Connect, and room-adaptive EQ.',
        price: 18499,
        compare_at_price: 21999,
        specifications: JSON.stringify({
          Amplification: '90W Class-D Bi-Amped',
          'Frequency Response': '42Hz – 24kHz',
          Streaming: 'Wi-Fi, AirPlay 2, Bluetooth 5.3, Optical',
          Dimensions: '210 × 140 × 125 mm',
          Finish: 'Bead-Blasted Silver & Warm Grey Fabric',
        }),
        is_featured: true,
        is_trending: false,
        is_bestseller: true,
        is_active: true,
        avg_rating: 4.8,
        review_count: 1,
        sold_count: 34,
        stock: 16,
        images: [
          { key: 'seed/prod-speaker.jpg', primary: true },
          { key: 'seed/promo-dusk.jpg', primary: false },
        ],
      },
      {
        id: uuidv4(),
        category_id: catAudioId,
        name: 'KOVA Precision Desktop DAC & Amp',
        slug: 'kova-precision-desktop-dac-amp',
        sku: 'KOVA-AUD-003',
        short_description: 'Balanced 32-bit ESS Sabre reference amplifier with stepped analog attenuator.',
        description:
          'Designed to drive high-impedance studio headphones effortlessly, the KOVA Precision DAC combines a solid machined aluminum enclosure with dual 4.4mm balanced and 6.35mm outputs.',
        price: 14999,
        compare_at_price: 16999,
        specifications: JSON.stringify({
          'DAC Architecture': 'Dual ESS ES9039Q2M',
          'Output Power': '2,400mW @ 32 Ohms (Balanced)',
          Inputs: 'USB-C, Coaxial, Optical TOSLINK',
          Outputs: '4.4mm Pentaconn, 6.35mm SE, RCA Pre-out',
        }),
        is_featured: false,
        is_trending: true,
        is_bestseller: false,
        is_active: true,
        avg_rating: 0,
        review_count: 0,
        sold_count: 19,
        stock: 12,
        images: [{ key: 'seed/prod-dac.jpg', primary: true }],
      },
      {
        id: uuidv4(),
        category_id: catDeskId,
        name: 'KOVA Tactile-75 Wireless Mechanical Keyboard',
        slug: 'kova-tactile-75-mechanical-keyboard',
        sku: 'KOVA-DSK-001',
        short_description: 'Gasket-mounted 75% CNC aluminum mechanical keyboard with PBT dye-sub keycaps.',
        description:
          'Built for silent studio typing all day. Gasket-isolated polycarbonate plate, hot-swappable lubricated tactile switches, QMK/VIA programmability, and tri-mode wireless connectivity across Mac, Windows, and Linux.',
        price: 12499,
        compare_at_price: 14999,
        specifications: JSON.stringify({
          Layout: '75% Compact (84 Keys)',
          Chassis: 'CNC 6063 Anodized Aluminum',
          Switches: 'KOVA Tactile Brown (Hot-Swappable)',
          Keycaps: '1.6mm Double-Shot PBT',
          Battery: '4,000mAh (Up to 180 Hours)',
        }),
        is_featured: true,
        is_trending: true,
        is_bestseller: true,
        is_active: true,
        avg_rating: 5.0,
        review_count: 1,
        sold_count: 63,
        stock: 30,
        images: [
          { key: 'seed/prod-keyboard.jpg', primary: true },
          { key: 'seed/hero-banner.jpg', primary: false },
        ],
      },
      {
        id: uuidv4(),
        category_id: catDeskId,
        name: 'KOVA Dual MagSafe Walnut Charging Dock',
        slug: 'kova-dual-magsafe-walnut-dock',
        sku: 'KOVA-DSK-002',
        short_description: 'Weighted aluminum & solid American walnut 15W Qi2 magnetic charging stand.',
        description:
          'Elevates your phone and wireless earbuds on a solid walnut plinth backed by an anodized steel counterweight so single-handed detachment never lifts the dock.',
        price: 6999,
        compare_at_price: 8499,
        specifications: JSON.stringify({
          Output: '15W Qi2 Magnetic + 5W Secondary Pad',
          Materials: 'Oiled American Walnut, Anodized Aluminum',
          Cable: '2m Braided USB-C Included',
          Weight: '680g Weighted Base',
        }),
        is_featured: true,
        is_trending: false,
        is_bestseller: false,
        is_active: true,
        avg_rating: 0,
        review_count: 0,
        sold_count: 41,
        stock: 42,
        images: [{ key: 'seed/prod-dock.jpg', primary: true }],
      },
      {
        id: uuidv4(),
        category_id: catLightId,
        name: 'KOVA Cantilever LED Task Lamp',
        slug: 'kova-cantilever-led-task-lamp',
        sku: 'KOVA-LGT-001',
        short_description: 'CRI 97+ architectural desk lamp with precision counterweight and stepless dimming.',
        description:
          'Balanced on twin frictionless brass pivots, the Cantilever Task Lamp bathes your desk in glare-free 2700K–5000K spectrum light with a touch-capacitive rotary dimmer built directly into its weighted cylinder base.',
        price: 11499,
        compare_at_price: 13499,
        specifications: JSON.stringify({
          'Color Accuracy': 'CRI 97+ Full Spectrum',
          'Color Temp': '2700K Warm to 5000K Daylight',
          LuminousFlux: '950 Lumens (Flicker-Free)',
          Materials: 'Matte Powder-Coated Steel & Brushed Brass',
        }),
        is_featured: true,
        is_trending: false,
        is_bestseller: true,
        is_active: true,
        avg_rating: 0,
        review_count: 0,
        sold_count: 27,
        stock: 18,
        images: [
          { key: 'seed/prod-lamp.jpg', primary: true },
          { key: 'seed/promo-dusk.jpg', primary: false },
        ],
      },
      {
        id: uuidv4(),
        category_id: catLightId,
        name: 'KOVA Meridian Brass & Amber Desk Clock',
        slug: 'kova-meridian-brass-desk-clock',
        sku: 'KOVA-LGT-002',
        short_description: 'Solid brushed brass timepiece with auto-dimming warm amber LED matrix.',
        description:
          'A quiet companion for deep-work intervals. Machined from solid unlacquered brass that develops a rich natural patina over time, paired with a diffused sapphire-glass amber display.',
        price: 7499,
        compare_at_price: null,
        specifications: JSON.stringify({
          Display: 'Warm Amber Micro-LED (Ambient Light Sensor)',
          Body: 'CNC Brushed Brass & Matte Black Aluminum',
          Power: 'USB-C with 30-Day Backup Cell',
          Dimensions: '155 × 68 × 48 mm',
        }),
        is_featured: false,
        is_trending: true,
        is_bestseller: false,
        is_active: true,
        avg_rating: 0,
        review_count: 0,
        sold_count: 22,
        stock: 4, // Intentional low stock alert for Admin Inventory
        images: [{ key: 'seed/prod-clock.jpg', primary: true }],
      },
      {
        id: uuidv4(),
        category_id: catCarryId,
        name: 'KOVA Atelier Cognac & Canvas Laptop Folio',
        slug: 'kova-atelier-cognac-laptop-folio',
        sku: 'KOVA-CRY-001',
        short_description: 'Water-resistant Scottish waxed canvas and full-grain leather sleeve for 14"–16" laptops.',
        description:
          'Tailored with high-density wool felt lining, YKK Excella solid brass zippers, and structured gusseted pockets for chargers, notebooks, and styluses.',
        price: 5499,
        compare_at_price: 6499,
        specifications: JSON.stringify({
          Compatibility: 'Up to 16-inch MacBook Pro / Laptops',
          Exterior: 'Vegetable-Tanned Full-Grain Leather & 18oz Waxed Canvas',
          Lining: '100% Merino Wool Felt',
          Hardware: 'Solid Brass YKK Excella Zipper',
        }),
        is_featured: false,
        is_trending: true,
        is_bestseller: true,
        is_active: true,
        avg_rating: 0,
        review_count: 0,
        sold_count: 52,
        stock: 35,
        images: [{ key: 'seed/prod-folio.jpg', primary: true }],
      },
      {
        id: uuidv4(),
        category_id: catLivingId,
        name: 'KOVA Atelier Gooseneck Pour-Over Kettle',
        slug: 'kova-atelier-gooseneck-kettle',
        sku: 'KOVA-LIV-001',
        short_description: '1°C precision PID temperature-controlled ceramic & steel pour-over kettle.',
        description:
          'Crafted for calm morning studio rituals. Features a laminar-flow gooseneck spout, rapid 1200W heating element, 60-minute hold timer, and ultra-slim anodized dial base.',
        price: 8999,
        compare_at_price: 10499,
        specifications: JSON.stringify({
          Capacity: '900 ml',
          'Temp Range': '40°C – 100°C (1°C PID Precision)',
          Power: '1200W Quick-Heat Base',
          Materials: 'Matte Ceramic Finish 304 Steel & Walnut Accent',
        }),
        is_featured: true,
        is_trending: false,
        is_bestseller: false,
        is_active: true,
        avg_rating: 0,
        review_count: 0,
        sold_count: 29,
        stock: 21,
        images: [{ key: 'seed/prod-kettle.jpg', primary: true }],
      },
    ];

    await queryInterface.bulkInsert(
      'products',
      products.map(({ stock, images, ...p }) => ({
        ...p,
        created_at: daysAgo(15),
        updated_at: now,
      }))
    );

    const productImagesRows = [];
    const inventoryRows = [];
    for (const p of products) {
      inventoryRows.push({
        id: uuidv4(),
        product_id: p.id,
        stock_quantity: p.stock,
        reserved_quantity: 0,
        low_stock_threshold: 5,
        warehouse_location: 'MUM-WH-01',
        created_at: now,
        updated_at: now,
      });
      p.images.forEach((img, idx) => {
        productImagesRows.push({
          id: uuidv4(),
          product_id: p.id,
          s3_key: img.key,
          alt_text: p.name,
          is_primary: img.primary,
          sort_order: idx,
          mime_type: 'image/jpeg',
          created_at: now,
          updated_at: now,
        });
      });
    }

    await queryInterface.bulkInsert('product_images', productImagesRows);
    await queryInterface.bulkInsert('inventory', inventoryRows);

    // Wishlist defaults for Aarav
    await queryInterface.bulkInsert('wishlist_items', [
      {
        id: uuidv4(),
        wishlist_id: aaravWishlistId,
        product_id: products[5].id,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        wishlist_id: aaravWishlistId,
        product_id: products[8].id,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 5. Coupons
    await queryInterface.bulkInsert('coupons', [
      {
        id: uuidv4(),
        code: 'WELCOME10',
        description: '10% off your studio order (up to ₹3,000)',
        discount_type: 'percentage',
        discount_value: 10,
        min_order_amount: 2000,
        max_discount_amount: 3000,
        usage_limit: 500,
        used_count: 14,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        code: 'KOVA1500',
        description: 'Flat ₹1,500 off orders above ₹10,000',
        discount_type: 'fixed',
        discount_value: 1500,
        min_order_amount: 10000,
        max_discount_amount: null,
        usage_limit: 200,
        used_count: 6,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: uuidv4(),
        code: 'STUDIO20',
        description: '20% off flagship workspace upgrades (up to ₹5,000)',
        discount_type: 'percentage',
        discount_value: 20,
        min_order_amount: 15000,
        max_discount_amount: 5000,
        usage_limit: 100,
        used_count: 3,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 6. Seeded Historical Orders, Payments, and Verified Reviews
    const ord1Id = uuidv4();
    const ord2Id = uuidv4();
    const ord3Id = uuidv4();
    const ord4Id = uuidv4();

    const aaravShipping = JSON.stringify({
      fullName: 'Aarav Mehta',
      phone: '+91 98111 45210',
      addressLine1: '402 Horizon Crest, Bandra West',
      addressLine2: 'Near Pali Hill',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400050',
      country: 'India',
    });

    const priyaShipping = JSON.stringify({
      fullName: 'Priya Nair',
      phone: '+91 99450 88712',
      addressLine1: '18 Indiranagar 12th Main',
      addressLine2: 'HAL 2nd Stage',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    });

    await queryInterface.bulkInsert('orders', [
      {
        id: ord1Id,
        order_number: 'KOVA-20261205-A19F2C',
        user_id: aaravId,
        status: 'delivered',
        payment_status: 'paid',
        payment_method: 'razorpay',
        subtotal: 37498,
        discount_amount: 0,
        shipping_amount: 0,
        tax_amount: 4500,
        total_amount: 41998,
        shipping_address: aaravShipping,
        tracking_number: 'BLUEDART-8841209',
        carrier: 'BlueDart Express',
        created_at: daysAgo(10),
        updated_at: daysAgo(6),
      },
      {
        id: ord2Id,
        order_number: 'KOVA-20261209-B44D1E',
        user_id: priyaId,
        status: 'delivered',
        payment_status: 'paid',
        payment_method: 'razorpay',
        subtotal: 18499,
        discount_amount: 1850,
        shipping_amount: 0,
        tax_amount: 1998,
        total_amount: 18647,
        coupon_code: 'WELCOME10',
        shipping_address: priyaShipping,
        tracking_number: 'DELHIVERY-492018',
        carrier: 'Delhivery Air',
        created_at: daysAgo(6),
        updated_at: daysAgo(3),
      },
      {
        id: ord3Id,
        order_number: 'KOVA-20261213-C72A09',
        user_id: aaravId,
        status: 'shipped',
        payment_status: 'paid',
        payment_method: 'razorpay',
        subtotal: 11499,
        discount_amount: 0,
        shipping_amount: 0,
        tax_amount: 1380,
        total_amount: 12879,
        shipping_address: aaravShipping,
        tracking_number: 'BLUEDART-9910421',
        carrier: 'BlueDart Express',
        created_at: daysAgo(3),
        updated_at: daysAgo(1),
      },
      {
        id: ord4Id,
        order_number: 'KOVA-20261215-D18E55',
        user_id: priyaId,
        status: 'processing',
        payment_status: 'paid',
        payment_method: 'razorpay',
        subtotal: 14498,
        discount_amount: 0,
        shipping_amount: 0,
        tax_amount: 1740,
        total_amount: 16238,
        shipping_address: priyaShipping,
        created_at: daysAgo(1),
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('order_items', [
      {
        id: uuidv4(),
        order_id: ord1Id,
        product_id: products[0].id,
        product_name: products[0].name,
        product_sku: products[0].sku,
        product_image_key: 'seed/prod-headphones.jpg',
        quantity: 1,
        unit_price: 24999,
        total_price: 24999,
        created_at: daysAgo(10),
        updated_at: daysAgo(10),
      },
      {
        id: uuidv4(),
        order_id: ord1Id,
        product_id: products[3].id,
        product_name: products[3].name,
        product_sku: products[3].sku,
        product_image_key: 'seed/prod-keyboard.jpg',
        quantity: 1,
        unit_price: 12499,
        total_price: 12499,
        created_at: daysAgo(10),
        updated_at: daysAgo(10),
      },
      {
        id: uuidv4(),
        order_id: ord2Id,
        product_id: products[1].id,
        product_name: products[1].name,
        product_sku: products[1].sku,
        product_image_key: 'seed/prod-speaker.jpg',
        quantity: 1,
        unit_price: 18499,
        total_price: 18499,
        created_at: daysAgo(6),
        updated_at: daysAgo(6),
      },
      {
        id: uuidv4(),
        order_id: ord3Id,
        product_id: products[5].id,
        product_name: products[5].name,
        product_sku: products[5].sku,
        product_image_key: 'seed/prod-lamp.jpg',
        quantity: 1,
        unit_price: 11499,
        total_price: 11499,
        created_at: daysAgo(3),
        updated_at: daysAgo(3),
      },
      {
        id: uuidv4(),
        order_id: ord4Id,
        product_id: products[8].id,
        product_name: products[8].name,
        product_sku: products[8].sku,
        product_image_key: 'seed/prod-kettle.jpg',
        quantity: 1,
        unit_price: 8999,
        total_price: 8999,
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
      {
        id: uuidv4(),
        order_id: ord4Id,
        product_id: products[7].id,
        product_name: products[7].name,
        product_sku: products[7].sku,
        product_image_key: 'seed/prod-folio.jpg',
        quantity: 1,
        unit_price: 5499,
        total_price: 5499,
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
    ]);

    await queryInterface.bulkInsert('payments', [
      {
        id: uuidv4(),
        order_id: ord1Id,
        user_id: aaravId,
        provider: 'razorpay',
        razorpay_order_id: 'order_seed_100001',
        razorpay_payment_id: 'pay_seed_100001',
        amount: 41998,
        currency: 'INR',
        status: 'captured',
        metadata: JSON.stringify({ seeded: true }),
        paid_at: daysAgo(10),
        created_at: daysAgo(10),
        updated_at: daysAgo(10),
      },
      {
        id: uuidv4(),
        order_id: ord2Id,
        user_id: priyaId,
        provider: 'razorpay',
        razorpay_order_id: 'order_seed_100002',
        razorpay_payment_id: 'pay_seed_100002',
        amount: 18647,
        currency: 'INR',
        status: 'captured',
        metadata: JSON.stringify({ seeded: true }),
        paid_at: daysAgo(6),
        created_at: daysAgo(6),
        updated_at: daysAgo(6),
      },
      {
        id: uuidv4(),
        order_id: ord3Id,
        user_id: aaravId,
        provider: 'razorpay',
        razorpay_order_id: 'order_seed_100003',
        razorpay_payment_id: 'pay_seed_100003',
        amount: 12879,
        currency: 'INR',
        status: 'captured',
        metadata: JSON.stringify({ seeded: true }),
        paid_at: daysAgo(3),
        created_at: daysAgo(3),
        updated_at: daysAgo(3),
      },
      {
        id: uuidv4(),
        order_id: ord4Id,
        user_id: priyaId,
        provider: 'razorpay',
        razorpay_order_id: 'order_seed_100004',
        razorpay_payment_id: 'pay_seed_100004',
        amount: 16238,
        currency: 'INR',
        status: 'captured',
        metadata: JSON.stringify({ seeded: true }),
        paid_at: daysAgo(1),
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
    ]);

    // 7. Verified Reviews
    await queryInterface.bulkInsert('reviews', [
      {
        id: uuidv4(),
        product_id: products[0].id,
        user_id: aaravId,
        order_id: ord1Id,
        rating: 5,
        title: 'Reference clarity with zero listening fatigue',
        comment:
          'The anodized aluminum yokes feel bulletproof and the neutral tuning is superb for long editing sessions. Multipoint switching between MacBook and phone works seamlessly.',
        is_verified_purchase: true,
        is_approved: true,
        created_at: daysAgo(5),
        updated_at: daysAgo(5),
      },
      {
        id: uuidv4(),
        product_id: products[0].id,
        user_id: priyaId,
        order_id: ord2Id,
        rating: 5,
        title: 'Industrial design perfected',
        comment:
          'Bought these after trying them at a friend’s studio. The copper accent detail and lambswool cushion comfort justify every rupee.',
        is_verified_purchase: true,
        is_approved: true,
        created_at: daysAgo(4),
        updated_at: daysAgo(4),
      },
      {
        id: uuidv4(),
        product_id: products[3].id,
        user_id: aaravId,
        order_id: ord1Id,
        rating: 5,
        title: 'Best gasket acoustic feel out of the box',
        comment:
          'The PBT terracotta keycaps look incredible under warm desk lighting and the tactile bump is crisp without loud clatter.',
        is_verified_purchase: true,
        is_approved: true,
        created_at: daysAgo(4),
        updated_at: daysAgo(4),
      },
      {
        id: uuidv4(),
        product_id: products[1].id,
        user_id: priyaId,
        order_id: ord2Id,
        rating: 5,
        title: 'Fills an entire living room effortlessly',
        comment:
          'The knurled aluminum volume dial is addictive to turn. Bass stays tight even at higher volumes with zero cabinet resonance.',
        is_verified_purchase: true,
        is_approved: true,
        created_at: daysAgo(2),
        updated_at: daysAgo(2),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('reviews', null, {});
    await queryInterface.bulkDelete('payments', null, {});
    await queryInterface.bulkDelete('order_items', null, {});
    await queryInterface.bulkDelete('orders', null, {});
    await queryInterface.bulkDelete('wishlist_items', null, {});
    await queryInterface.bulkDelete('wishlists', null, {});
    await queryInterface.bulkDelete('cart_items', null, {});
    await queryInterface.bulkDelete('carts', null, {});
    await queryInterface.bulkDelete('coupons', null, {});
    await queryInterface.bulkDelete('inventory', null, {});
    await queryInterface.bulkDelete('product_images', null, {});
    await queryInterface.bulkDelete('products', null, {});
    await queryInterface.bulkDelete('categories', null, {});
    await queryInterface.bulkDelete('addresses', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
