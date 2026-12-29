export type ScentNotes = {
  top: string[];
  heart: string[];
  base: string[];
};

export type BottleSize = {
  id: string;
  label: string;
  volumeMl: number;
  priceInr: number;
  priceIsPlaceholder: boolean;
  priceNote: string;
  sku: string;
  stock: number;
  active: boolean;
};

export type Product = {
  id: string;
  slug: string;
  position: number;
  name: string;
  epithet: string;
  tagline: string;
  description: string;
  story: string;
  families: string[];
  notes: ScentNotes;
  sizes: BottleSize[];
  active: boolean;
  safetyChecked: boolean;
  /** Visible in the shop as Coming Soon; never buyable until listed. */
  comingSoon: boolean;
  image: string;
  imageAlt: string;
  accent: string;
  /** Admin-only formula copy. Stripped from the public catalog and product pages. */
  ingredients: string;
  safety: string;
};

/** Listed shop product without private formula/ingredient copy. */
export type PublicProduct = Omit<Product, "ingredients">;

export type InventoryItem = {
  id: string;
  name: string;
  sku: string;
  kind: "packaging" | "component" | "other";
  quantity: number;
  reorderAt: number;
  unit: string;
  note: string;
};

export type DiscountCode = {
  code: string;
  type: "percent" | "flat";
  value: number;
  active: boolean;
  minSubtotal: number;
  label: string;
};

export type HomeContent = {
  heroLine: string;
  tagline: string;
  cta: string;
  announcement: string;
  storyTitle: string;
  storyTeaser: string;
};

export type Address = {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  country: "IN";
};

export type OrderItem = {
  productId: string;
  slug: string;
  name: string;
  sizeId: string;
  sizeLabel: string;
  sku: string;
  qty: number;
  unitPriceInr: number;
  priceIsPlaceholder: boolean;
  /** Square sleek-finish 10 ml packaging upgrade (+₹29). */
  premiumBottle?: boolean;
};

export type TimelineEvent = {
  key: string;
  label: string;
  at: string;
  note?: string;
};

export type TrackingActivity = {
  at: string;
  status: string;
  location?: string;
};

export type ShipmentInfo = {
  mock: boolean;
  orderId?: string;
  shipmentId?: string;
  awb?: string;
  courier?: string;
  status?: string;
  trackingUrl?: string;
  error?: string;
  activities: TrackingActivity[];
};

export type FulfilmentStatus = "processing" | "dispatched" | "delivered" | "cancelled";

export type OrderRating = {
  productId: string;
  name: string;
  rating: number;
};

export type OrderReview = {
  ratings: OrderRating[];
  feedback: string;
  recommendations: string;
  submittedAt: string;
};

export type Order = {
  id: string;
  userId?: string;
  email: string;
  phone: string;
  address: Address;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  discountCode?: string;
  shipping: number;
  shippingMode?: ShippingPlan;
  total: number;
  paymentStatus: "pending" | "paid" | "failed";
  paymentMethod: "razorpay" | "preview";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpayPaymentLinkId?: string;
  razorpayReferenceId?: string;
  ownerNotifiedAt?: string;
  buyerNotifiedAt?: string;
  buyerTrackingAt?: string;
  fulfilmentStatus: FulfilmentStatus;
  shipment?: ShipmentInfo;
  timeline: TimelineEvent[];
  review?: OrderReview;
  createdAt: string;
  updatedAt: string;
};

export type CheckoutSession = {
  id: string;
  userId?: string;
  items: OrderItem[];
  address: Address;
  subtotal: number;
  discount: number;
  discountCode?: string;
  shipping: number;
  shippingMode?: ShippingPlan;
  total: number;
  courier: string;
  etaDays: number;
  shippingMock: boolean;
  razorpayOrderId?: string;
  paymentLinkId?: string;
  paymentLinkUrl?: string;
  paymentLinkExpiresAt?: string;
  status: "pending" | "paid";
  orderId?: string;
  createdAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  createdAt: string;
  kind?: "contact" | "feedback";
  fragrance?: string;
  /** True when the note matches a paid AURA order. */
  fromBuyer?: boolean;
  orderId?: string;
};

export type StoredUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash?: string;
  createdAt: string;
};

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  admin: boolean;
};

export type CartLine = {
  productId: string;
  sizeId: string;
  qty: number;
  /** Square sleek-finish 10 ml packaging upgrade (+₹29). */
  premiumBottle?: boolean;
};

export type ShippingPlan = "Express" | "Surface";

export type ShippingOption = {
  mode: ShippingPlan;
  label: string;
  shippingInr: number;
  etaDays: number;
  message: string;
};

export type Serviceability = {
  serviceable: boolean;
  pincode: string;
  shippingInr: number;
  etaDays: number;
  courier: string;
  mock: boolean;
  message: string;
  shippingMode?: ShippingPlan;
  options?: ShippingOption[];
};

export type PublicCatalog = {
  products: PublicProduct[];
  content: HomeContent;
  offers: { code: string; label: string; type: "percent" | "flat"; value: number; minSubtotal: number }[];
  preview: boolean;
  payments: "razorpay" | "preview";
  shipping: "delhivery" | "preview";
};

export type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  orders: number;
  spend: number;
  createdAt: string;
};
