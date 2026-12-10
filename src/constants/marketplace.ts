import type {CategoryItem, Listing, ListingCondition, ReportReason} from '../types/marketplace';

export const APP_NAME = 'Indian Bazaar';
export const APP_TAGLINE = "India's Apna Buy & Sell Market";
export const ADMIN_BOOTSTRAP_EMAIL = 'manishkumaryt585@gmail.com';

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {id: 'mobiles', name: 'Mobiles', nameHi: 'मोबाइल', icon: 'Smartphone', order: 1, isActive: true},
  {id: 'electronics', name: 'Electronics', nameHi: 'इलेक्ट्रॉनिक्स', icon: 'Laptop', order: 2, isActive: true},
  {id: 'cars', name: 'Cars', nameHi: 'कारें', icon: 'Car', order: 3, isActive: true},
  {id: 'bikes', name: 'Bikes and Scooters', nameHi: 'बाइक और स्कूटर', icon: 'Bike', order: 4, isActive: true},
  {id: 'property', name: 'Property', nameHi: 'प्रॉपर्टी', icon: 'Building2', order: 5, isActive: true},
  {id: 'furniture', name: 'Furniture', nameHi: 'फर्नीचर', icon: 'Armchair', order: 6, isActive: true},
  {id: 'fashion', name: 'Fashion', nameHi: 'फ़ैशन', icon: 'Shirt', order: 7, isActive: true},
  {id: 'appliances', name: 'Home Appliances', nameHi: 'घरेलू उपकरण', icon: 'Refrigerator', order: 8, isActive: true},
  {id: 'jobs', name: 'Jobs', nameHi: 'नौकरियाँ', icon: 'Briefcase', order: 9, isActive: true},
  {id: 'books', name: 'Books', nameHi: 'किताबें', icon: 'BookOpen', order: 10, isActive: true},
  {id: 'sports', name: 'Sports', nameHi: 'खेल सामग्री', icon: 'Trophy', order: 11, isActive: true},
  {id: 'agriculture', name: 'Agriculture', nameHi: 'कृषि', icon: 'Sprout', order: 12, isActive: true},
  {id: 'pets', name: 'Pets', nameHi: 'पालतू पशु', icon: 'PawPrint', order: 13, isActive: true},
  {id: 'other', name: 'Other Products', nameHi: 'अन्य सामान', icon: 'Package', order: 14, isActive: true},
];

export const INDIAN_CITIES: string[] = [
  'All India',
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Lucknow',
  'Chandigarh',
  'Indore',
  'Surat',
  'Kochi',
  'Patna',
  'Bhopal',
];

export const LISTING_CONDITIONS: ListingCondition[] = [
  'Brand New',
  'Like New',
  'Gently Used',
  'Used',
  'Refurbished',
];

export const REPORT_REASONS: ReportReason[] = [
  'Fraud / Scam',
  'Prohibited Item',
  'Fake Product',
  'Spam / Duplicate',
  'Abusive Seller',
  'Wrong Price / Info',
];

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_bazaar_banner_1796835205682.jpg';

export const STARTER_SHOWCASE_LISTINGS: Listing[] = [
  {
    id: 'showcase-iphone-15-pro',
    sellerId: 'showcase_seller_1',
    sellerName: 'Aarav Sharma',
    title: 'iPhone 15 Pro 256GB Natural Titanium — Bill & Box',
    description:
      'Gently used 8-month-old iPhone 15 Pro in Natural Titanium. 94% battery health, Indian retail unit purchased in Bandra with original GST invoice, USB-C cable, and AppleCare+ coverage.',
    price: 89500,
    negotiable: true,
    category: 'Mobiles',
    condition: 'Like New',
    city: 'Mumbai',
    locality: 'Bandra West',
    images: ['/src/assets/images/product_smartphone_pro_1796835205505.jpg'],
    status: 'active',
    featured: true,
    viewsCount: 148,
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    isShowcase: true,
  },
  {
    id: 'showcase-cruiser-motorcycle',
    sellerId: 'showcase_seller_2',
    sellerName: 'Vikramjeet Singh',
    title: '2023 Classic 350 Matte Black Cruiser — Single Owner',
    description:
      'Well-maintained matte black cruiser motorcycle with 7,400 km on the odometer. All services completed at authorized workshop, comprehensive insurance valid until next year, zero accidents.',
    price: 168000,
    negotiable: true,
    category: 'Bikes and Scooters',
    condition: 'Like New',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    images: ['/src/assets/images/product_royal_bike_1796835204790.jpg'],
    status: 'active',
    featured: true,
    viewsCount: 214,
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    isShowcase: true,
  },
  {
    id: 'showcase-teak-sofa',
    sellerId: 'showcase_seller_3',
    sellerName: 'Meera Nair',
    title: 'Handcrafted Solid Burma Teak 3-Seater Linen Sofa',
    description:
      'Custom carpenter-built solid teak wood sofa with removable, washable ivory linen cushions. Zero sagging, termite-treated frame. Selling due to interstate relocation.',
    price: 34000,
    negotiable: true,
    category: 'Furniture',
    condition: 'Gently Used',
    city: 'Pune',
    locality: 'Koregaon Park',
    images: ['/src/assets/images/product_teak_sofa_1796835206673.jpg'],
    status: 'active',
    featured: true,
    viewsCount: 93,
    createdAt: new Date(Date.now() - 1000 * 60 * 420).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 420).toISOString(),
    isShowcase: true,
  },
  {
    id: 'showcase-mirrorless-camera',
    sellerId: 'showcase_seller_4',
    sellerName: 'Rohan Malhotra',
    title: 'Fujifilm X-T5 Mirrorless Camera + 35mm f/1.4 Prime',
    description:
      'Low shutter count (under 4,200 actuations) mirrorless camera body paired with 35mm prime lens, two original batteries, leather strap, and UV filter.',
    price: 118000,
    negotiable: false,
    category: 'Electronics',
    condition: 'Like New',
    city: 'Delhi NCR',
    locality: 'Hauz Khas',
    images: ['/src/assets/images/product_mirrorless_camera_1796835207249.jpg'],
    status: 'active',
    featured: false,
    viewsCount: 176,
    createdAt: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    isShowcase: true,
  },
  {
    id: 'showcase-2bhk-apartment',
    sellerId: 'showcase_seller_5',
    sellerName: 'Ananya Deshmukh',
    title: 'Sunlit 2BHK Apartment for Rent — Semi-Furnished Balcony',
    description:
      '1,180 sq ft east-facing 2BHK with spacious garden balcony, modular kitchen, covered stilt parking, and 24x7 power backup. Family or working professionals preferred.',
    price: 32000,
    negotiable: false,
    category: 'Property',
    condition: 'Brand New',
    city: 'Hyderabad',
    locality: 'Gachibowli',
    images: ['/src/assets/images/product_apartment_interior_1796835207845.jpg'],
    status: 'active',
    featured: true,
    viewsCount: 312,
    createdAt: new Date(Date.now() - 1000 * 60 * 960).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 960).toISOString(),
    isShowcase: true,
  },
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeDate(input: unknown): string {
  let date: Date | null = null;
  if (input && typeof input === 'object' && 'toDate' in input && typeof (input as {toDate: () => Date}).toDate === 'function') {
    date = (input as {toDate: () => Date}).toDate();
  } else if (typeof input === 'string' || typeof input === 'number') {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  } else if (input instanceof Date) {
    date = input;
  }

  if (!date) return 'Just now';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'});
}
