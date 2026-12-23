/**
 * Seed Presets — Edit demo accounts, suppliers, medicines, batch plans,
 * and clinical interaction rules here.
 */
export const SEED_DEMO_PASSWORD = "Password123!";

export const SEED_USERS = [
  { id: "u1", name: "Mst. Munni Khatun", email: "admin@medistock.com", role: "ADMIN", phone: "01711000001" },
  { id: "u2", name: "Md. Rakib Hasan", email: "pharmacist@medistock.com", role: "PHARMACIST", phone: "01811000002" },
  { id: "u3", name: "Sadia Rahman", email: "customer@medistock.com", role: "CUSTOMER", phone: "01711223344" },
];

export const SEED_SUPPLIERS = [
  { id: "s1", name: "Square Pharmaceuticals Ltd.", contactPerson: "Kamrul Islam", phone: "01713000101", email: "depot.dhk@squarepharma.com.bd", address: "Square Centre, Mohakhali, Dhaka", leadTimeDays: 3 },
  { id: "s2", name: "Beximco Pharmaceuticals Ltd.", contactPerson: "Shafiqul Alam", phone: "01713000202", address: "Tejgaon I/A, Dhaka", leadTimeDays: 4 },
  { id: "s3", name: "Incepta Pharmaceuticals Ltd.", contactPerson: "Nusrat Jahan", phone: "01713000303", address: "Savar, Dhaka", leadTimeDays: 5 },
  { id: "s4", name: "Renata Limited", contactPerson: "Tanvir Ahmed", phone: "01713000404", address: "Mirpur-14, Dhaka", leadTimeDays: 4 },
  { id: "s5", name: "ACI Limited", contactPerson: "Farhana Akter", phone: "01713000505", address: "Tejgaon, Dhaka", leadTimeDays: 6 },
  { id: "s6", name: "ACME Laboratories Ltd.", contactPerson: "Jahid Hossain", phone: "01713000606", address: "Dhamrai, Dhaka", leadTimeDays: 5 },
];

export const SEED_MEDICINES = [
  { id: "m1", brandName: "Napa Extra", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", category: "Tablet", manufacturer: "Beximco", reorderLevel: 300, unitPrice: 2.5, purchasePrice: 2.0, supplierId: "s2", packSize: "Per Tablet (Strip 10)", discountPercent: 0, requiresPrescription: false },
  { id: "m2", brandName: "Ace Plus", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", category: "Tablet", manufacturer: "Square", reorderLevel: 200, unitPrice: 2.5, purchasePrice: 2.05, supplierId: "s1", packSize: "Per Tablet (Strip 10)", discountPercent: 8, requiresPrescription: false },
  { id: "m3", brandName: "Fast Plus", genericName: "Paracetamol + Caffeine", strength: "500mg+65mg", category: "Tablet", manufacturer: "ACI", reorderLevel: 150, unitPrice: 2.4, purchasePrice: 1.95, supplierId: "s5", packSize: "Per Tablet (Strip 10)", discountPercent: 10, requiresPrescription: false },
  { id: "m4", brandName: "Napa 500", genericName: "Paracetamol", strength: "500mg", category: "Tablet", manufacturer: "Beximco", reorderLevel: 400, unitPrice: 1.2, purchasePrice: 0.95, supplierId: "s2", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: false },
  { id: "m5", brandName: "Seclo 20", genericName: "Omeprazole", strength: "20mg", category: "Capsule", manufacturer: "Square", reorderLevel: 200, unitPrice: 6, purchasePrice: 4.8, supplierId: "s1", packSize: "Per Capsule", discountPercent: 10, requiresPrescription: false },
  { id: "m6", brandName: "Omenix 20", genericName: "Omeprazole", strength: "20mg", category: "Capsule", manufacturer: "Incepta", reorderLevel: 120, unitPrice: 5.5, purchasePrice: 4.3, supplierId: "s3", packSize: "Per Capsule", discountPercent: 12, requiresPrescription: false },
  { id: "m7", brandName: "Zimax 500", genericName: "Azithromycin", strength: "500mg", category: "Tablet", manufacturer: "Square", reorderLevel: 60, unitPrice: 40, purchasePrice: 32, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m8", brandName: "Azithrocin 500", genericName: "Azithromycin", strength: "500mg", category: "Tablet", manufacturer: "Beximco", reorderLevel: 50, unitPrice: 38, purchasePrice: 30.5, supplierId: "s2", packSize: "Per Tablet", discountPercent: 5, requiresPrescription: true },
  { id: "m9", brandName: "Monas 10", genericName: "Montelukast", strength: "10mg", category: "Tablet", manufacturer: "ACME", reorderLevel: 100, unitPrice: 16, purchasePrice: 12.8, supplierId: "s6", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m10", brandName: "Montene 10", genericName: "Montelukast", strength: "10mg", category: "Tablet", manufacturer: "Incepta", reorderLevel: 80, unitPrice: 15, purchasePrice: 12, supplierId: "s3", packSize: "Per Tablet", discountPercent: 6, requiresPrescription: true },
  { id: "m11", brandName: "Ciprocin 500", genericName: "Ciprofloxacin", strength: "500mg", category: "Tablet", manufacturer: "Square", reorderLevel: 80, unitPrice: 15, purchasePrice: 12, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m12", brandName: "Entacyd Plus", genericName: "Aluminium Hydroxide + Magnesium Hydroxide", strength: "200ml", category: "Suspension", manufacturer: "Square", reorderLevel: 30, unitPrice: 85, purchasePrice: 68, supplierId: "s1", packSize: "Bottle of 200 ml", discountPercent: 12, requiresPrescription: false },
  { id: "m13", brandName: "Ecosprin 75", genericName: "Aspirin", strength: "75mg", category: "Tablet", manufacturer: "ACI", reorderLevel: 200, unitPrice: 0.8, purchasePrice: 0.6, supplierId: "s5", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m14", brandName: "Warin 5", genericName: "Warfarin", strength: "5mg", category: "Tablet", manufacturer: "Renata", reorderLevel: 60, unitPrice: 8, purchasePrice: 6.2, supplierId: "s4", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m15", brandName: "Ramace 2.5", genericName: "Ramipril", strength: "2.5mg", category: "Tablet", manufacturer: "Square", reorderLevel: 100, unitPrice: 8, purchasePrice: 6.3, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: true },
  { id: "m16", brandName: "Kaloride", genericName: "Potassium Chloride", strength: "100ml", category: "Syrup", manufacturer: "Renata", reorderLevel: 20, unitPrice: 70, purchasePrice: 55, supplierId: "s4", packSize: "Bottle of 100 ml", discountPercent: 0, requiresPrescription: true },
  { id: "m17", brandName: "Fexo 120", genericName: "Fexofenadine", strength: "120mg", category: "Tablet", manufacturer: "Square", reorderLevel: 120, unitPrice: 9, purchasePrice: 7, supplierId: "s1", packSize: "Per Tablet", discountPercent: 10, requiresPrescription: false },
  { id: "m18", brandName: "Alatrol 10", genericName: "Cetirizine", strength: "10mg", category: "Tablet", manufacturer: "Square", reorderLevel: 150, unitPrice: 3, purchasePrice: 2.3, supplierId: "s1", packSize: "Per Tablet", discountPercent: 0, requiresPrescription: false },
  { id: "m19", brandName: "Napa Syrup", genericName: "Paracetamol", strength: "120mg/5ml", category: "Syrup", manufacturer: "Beximco", reorderLevel: 40, unitPrice: 45, purchasePrice: 36, supplierId: "s2", packSize: "Bottle of 60 ml", discountPercent: 11, requiresPrescription: false },
  { id: "m20", brandName: "Ceftron 1g", genericName: "Ceftriaxone", strength: "1g", category: "Injection", manufacturer: "Incepta", reorderLevel: 20, unitPrice: 190, purchasePrice: 155, supplierId: "s3", packSize: "Vial of 1 g", discountPercent: 0, requiresPrescription: true },
  { id: "m21", brandName: "Savlon Antiseptic", genericName: "Chlorhexidine + Cetrimide", strength: "500ml", category: "Syrup", manufacturer: "ACI", reorderLevel: 25, unitPrice: 165, purchasePrice: 132, supplierId: "s5", packSize: "Bottle of 500 ml", discountPercent: 15, requiresPrescription: false },
  { id: "m22", brandName: "Burna Cream", genericName: "Silver Sulfadiazine", strength: "1% w/w", category: "Ointment", manufacturer: "Square", reorderLevel: 30, unitPrice: 55, purchasePrice: 42, supplierId: "s1", packSize: "Tube of 25 g", discountPercent: 10, requiresPrescription: false },
  { id: "m23", brandName: "Bactroban Ointment", genericName: "Mupirocin", strength: "2% w/w", category: "Ointment", manufacturer: "ACI", reorderLevel: 20, unitPrice: 135, purchasePrice: 108, supplierId: "s5", packSize: "Tube of 15 g", discountPercent: 8, requiresPrescription: true },
  { id: "m24", brandName: "Normal Saline 0.9%", genericName: "Sodium Chloride", strength: "0.9% IV", category: "Saline", manufacturer: "Beximco", reorderLevel: 25, unitPrice: 95, purchasePrice: 74, supplierId: "s2", packSize: "Bag of 500 ml", discountPercent: 10, requiresPrescription: false },
];

// [medicineId, expiryOffsetDays, currentQuantity]
export const SEED_BATCH_PLAN = [
  ["m1", 22, 140], ["m1", 145, 600], ["m1", 400, 900],
  ["m2", 55, 80], ["m2", 300, 400],
  ["m3", 190, 250],
  ["m4", -6, 60], ["m4", 74, 500], ["m4", 520, 800],
  ["m5", 12, 45], ["m5", 210, 300],
  ["m6", 360, 180],
  ["m7", 40, 18], ["m7", 280, 30],
  ["m8", 160, 60],
  ["m9", 88, 70], ["m9", 330, 90],
  ["m10", 25, 40],
  ["m11", 63, 120],
  ["m12", 18, 12], ["m12", 240, 24],
  ["m13", 470, 600],
  ["m14", 150, 45],
  ["m15", 35, 60], ["m15", 410, 150],
  ["m16", 81, 14],
  ["m17", 9, 30], ["m17", 260, 200],
  ["m18", 58, 160], ["m18", 380, 300],
  ["m19", -15, 6], ["m19", 120, 50],
  ["m20", 200, 16],
  ["m21", 280, 40],
  ["m22", 220, 45],
  ["m23", 175, 25],
  ["m24", 310, 50],
];

export const SEED_INTERACTIONS = [
  { id: "i1", drugA: "Aspirin", drugB: "Warfarin", severity: "SEVERE", mechanism: "Additive antiplatelet and anticoagulant effect; aspirin also displaces warfarin from plasma proteins.", clinicalRisk: "Severe risk of gastrointestinal and intracranial bleeding.", recommendation: "Avoid co-dispensing. Refer to prescriber; if unavoidable, monitor INR closely." },
  { id: "i2", drugA: "Ciprofloxacin", drugB: "Aluminium Hydroxide", severity: "MODERATE", mechanism: "Polyvalent cations chelate ciprofloxacin in the gut, cutting absorption by up to 90%.", clinicalRisk: "Antibiotic treatment failure.", recommendation: "Take ciprofloxacin 2 h before or 6 h after the antacid." },
  { id: "i3", drugA: "Ciprofloxacin", drugB: "Magnesium Hydroxide", severity: "MODERATE", mechanism: "Magnesium forms insoluble chelates with fluoroquinolones.", clinicalRisk: "Reduced ciprofloxacin serum levels.", recommendation: "Separate doses by at least 2–6 hours." },
  { id: "i4", drugA: "Ramipril", drugB: "Potassium Chloride", severity: "SEVERE", mechanism: "ACE inhibitors reduce aldosterone, lowering potassium excretion.", clinicalRisk: "Hyperkalaemia, cardiac arrhythmia.", recommendation: "Do not dispense together without prescriber confirmation and serum K+ check." },
  { id: "i5", drugA: "Azithromycin", drugB: "Warfarin", severity: "MODERATE", mechanism: "Macrolides may potentiate warfarin's anticoagulant effect.", clinicalRisk: "Raised INR and bleeding risk.", recommendation: "Counsel patient; monitor INR during and after the course." },
  { id: "i6", drugA: "Aspirin", drugB: "Ramipril", severity: "LOW", mechanism: "NSAID-class prostaglandin inhibition may blunt antihypertensive effect at high doses.", clinicalRisk: "Slightly reduced blood pressure control.", recommendation: "Low-dose aspirin is generally acceptable; monitor BP." },
];
