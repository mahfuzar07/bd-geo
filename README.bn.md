# @mahfuzar/bd-geo

বাংলাদেশের প্রশাসনিক তথ্য (বিভাগ, জেলা, উপজেলা, ইউনিয়ন), বাংলা ও ইংরেজি অনুসন্ধান এবং অফলাইন জিওস্পেশাল (GPS, রিভার্স জিওকোডিং, দূরত্ব নির্ণয়, GeoJSON) টুলকিট।

- **৮টি বিভাগ**, **৬৪টি জেলা**, **১২টি সিটি কর্পোরেশন**, **৪৯৫টি উপজেলা**, এবং **১১৬টি মেট্রোপলিটন ও সিটি কর্পোরেশন থানা** (`DMP`, `CMP`, `KMP`, `RMP`, `SMP`, `BMP`, `RpMP`, `GMP` সহ)
- **৪,৫৪০টি ইউনিয়ন** (`@mahfuzar/bd-geo/unions` থেকে ঐচ্ছিক লোড)
- **অফলাইন রিভার্স ও ফরোয়ার্ড জিওকোডিং** (GeoJSON বাউন্ডারি সহ: `@mahfuzar/bd-geo/boundaries`)
- **বাংলা ও ইংরেজি পূর্ণ সাপোর্ট** (Unicode NFC ও বানান-ভিন্নতা নরমালাইজেশন)
- **কোনো রানটাইম ডিপেন্ডেন্সি নেই** — Node.js, ব্রাউজার, TypeScript ও React (`@mahfuzar/bd-geo/react`) সব জায়গায় ব্যবহারযোগ্য

---

## ইনস্টলেশন

```bash
npm install @mahfuzar/bd-geo
```

---

## দ্রুত শুরু (Quick Start)

```ts
import { BDGeo } from '@mahfuzar/bd-geo';

const geo = new BDGeo();

// সব বিভাগ (বাংলায়)
const divisions = geo.getDivisions({ language: 'bn' });

// কোনো বিভাগের জেলাসমূহ
const dhakaDistricts = geo.getDistrictsByDivision('ঢাকা');

// কোনো জেলার উপজেলা ও মেট্রো থানাসমূহ
const savarUpazilas = geo.getUpazilasByDistrict('dhaka');
const dhakaCityCorps = geo.getCityCorporationsByDistrict('dhaka'); // DNCC, DSCC
const dmpThanas = geo.getThanasByMetropolitan('DMP'); // ঢাকার ৫০টি মেট্রো থানা
const dhakaAll = geo.getSubDistrictsByDistrict('dhaka'); // উপজেলা + থানা একসাথে (৫৫টি)

// বাংলা বা ইংরেজিতে অনুসন্ধান
const results = geo.search('সাভার');

// পূর্ণাঙ্গ প্রশাসনিক ঠিকানা (বাংলায়)
const address = geo.getAddress('savar', { language: 'bn' });
// => "সাভার, ঢাকা জেলা, ঢাকা বিভাগ"
```

---

## ইউনিয়ন ও জিওবাউন্ডারি ব্যবহার

### ৪,৫৪০টি ইউনিয়ন সহ

```ts
import { createBDGeoWithUnions } from '@mahfuzar/bd-geo/unions';

const geo = createBDGeoWithUnions();
const unions = geo.getUnionsByUpazila('savar', { language: 'bn' });
```

### GPS কোঅর্ডিনেট থেকে অবস্থান নির্ণয় (Reverse Geocoding)

```ts
import { createBDGeoWithBoundaries } from '@mahfuzar/bd-geo/boundaries';
import { upazilaBoundaries } from '@mahfuzar/bd-geo/boundaries/upazilas';

const geo = createBDGeoWithBoundaries({
  boundaries: [upazilaBoundaries],
});

const location = geo.reverseGeocode(
  { latitude: 23.7937, longitude: 90.4066, altitude: 14 },
  { language: 'bn' },
);

console.log(location.formattedAddress);
console.log(location.accuracy); // 'polygon' | 'centroid' | 'none'
```

---

## React Hooks (`@mahfuzar/bd-geo/react`)

```tsx
import { useDivisions, useDistricts, useUpazilas, useBDGeo } from '@mahfuzar/bd-geo/react';
```

---

## ডেটাসেট কভারেজ ও সীমাবদ্ধতা

- **বিভাগ (৮)**, **জেলা (৬৪)**, **উপজেলা (৪৯৫)**, **ইউনিয়ন (৪,৫৪০)**: `nuhil/bangladesh-geocode` (MIT লাইসেন্স) থেকে সংগৃহীত ও যাচাইকৃত।
- **প্রশাসনিক সীমানা (GeoJSON)**: `geoBoundaries` (ADM1: CC0 1.0, ADM2/ADM3: CC BY 3.0 IGO, BBS/OCHA ROAP)।
- **গ্রাম (Village) ও মৌজা (Mouza)**: জাতীয় পর্যায়ে উন্মুক্ত লাইসেন্সযুক্ত সম্পূর্ণ মেশিন-পাঠযোগ্য ডেটাসেট না থাকায় মূল প্যাকেজে অন্তর্ভুক্ত করা হয়নি। তবে `registerVillages()`, `registerMouzas()`, এবং `registerProvider()` এর মাধ্যমে যেকোনো কাস্টম ডেটাসেট যুক্ত করা যাবে।
- **উচ্চতা (Altitude/Elevation)**: উৎস ডেটাসেটে উচ্চতার তথ্য না থাকায় অনুমানভিত্তিক মান যোগ করা হয়নি।

---

## লাইসেন্স

MIT
