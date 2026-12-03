export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export function isIndianMobile(value: string) {
  return /^[6-9]\d{9}$/.test(value);
}

export function normalizeEmail(input: string) {
  return input.trim().toLowerCase();
}

export const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;
export const PINCODE_FORMAT_MESSAGE = "Enter a valid 6-digit pincode.";
export const PINCODE_UNSERVICEABLE_MESSAGE = "Sorry, we don't deliver to this pincode yet.";

export function parcelWeightKg(units: number) {
  return Math.max(0.5, Number((Math.max(1, units) * 0.1).toFixed(2)));
}
