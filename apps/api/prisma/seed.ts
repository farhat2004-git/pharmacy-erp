import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { calculateRefill } from "@pharmacy-erp/shared";

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Seeding database...");

  // ---------------- Users ----------------
  const passwordHash = await bcrypt.hash("Password123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@pharmacy.local" },
    update: {},
    create: { name: "Alex Admin", email: "admin@pharmacy.local", passwordHash, role: "ADMIN", phone: "+911234500001" },
  });
  const pharmacist = await prisma.user.upsert({
    where: { email: "pharmacist@pharmacy.local" },
    update: {},
    create: { name: "Priya Pharmacist", email: "pharmacist@pharmacy.local", passwordHash, role: "PHARMACIST", phone: "+911234500002" },
  });
  const cashier = await prisma.user.upsert({
    where: { email: "cashier@pharmacy.local" },
    update: {},
    create: { name: "Chris Cashier", email: "cashier@pharmacy.local", passwordHash, role: "CASHIER", phone: "+911234500003" },
  });
  const invManager = await prisma.user.upsert({
    where: { email: "inventory@pharmacy.local" },
    update: {},
    create: { name: "Ivy Inventory", email: "inventory@pharmacy.local", passwordHash, role: "INVENTORY_MANAGER", phone: "+911234500004" },
  });
  const customerUser = await prisma.user.upsert({
    where: { email: "customer@pharmacy.local" },
    update: {},
    create: { name: "Cathy Customer", email: "customer@pharmacy.local", passwordHash, role: "CUSTOMER", phone: "+911234500005" },
  });

  // ---------------- Categories ----------------
  const categoryNames = ["Antibiotics", "Pain Relief", "Vitamins", "Diabetes", "Cardiac", "Allergy", "Cold & Flu", "Gastro", "Other"];
  const categories: Record<string, string> = {};
  for (const name of categoryNames) {
    const c = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
    categories[name] = c.id;
  }

  // ---------------- Suppliers ----------------
  const supplierData = [
    { name: "MedSource Distributors", companyName: "MedSource Pvt Ltd", phone: "+919000000001", email: "sales@medsource.example", taxNumber: "GST29AAAAA0000A1Z5", paymentTerms: "Net 30" },
    { name: "PharmaLine Wholesale", companyName: "PharmaLine Ltd", phone: "+919000000002", email: "orders@pharmaline.example", taxNumber: "GST29BBBBB0000B1Z5", paymentTerms: "Net 45" },
    { name: "HealthPlus Supplies", companyName: "HealthPlus Inc", phone: "+919000000003", email: "contact@healthplus.example", taxNumber: "GST29CCCCC0000C1Z5", paymentTerms: "Net 15" },
  ];
  const suppliers = [];
  for (const s of supplierData) {
    const existing = await prisma.supplier.findFirst({ where: { name: s.name } });
    const created = existing ?? (await prisma.supplier.create({ data: s }));
    suppliers.push(created);
  }

  // ---------------- Medicines ----------------
  const medicineDefs = [
    { name: "Amoxicillin 500mg", genericName: "Amoxicillin", category: "Antibiotics", dosageForm: "Capsule", strength: "500mg", unit: "capsule", reorderLevel: 50, prescriptionRequired: true },
    { name: "Azithromycin 250mg", genericName: "Azithromycin", category: "Antibiotics", dosageForm: "Tablet", strength: "250mg", unit: "tablet", reorderLevel: 40, prescriptionRequired: true },
    { name: "Paracetamol 500mg", genericName: "Paracetamol", category: "Pain Relief", dosageForm: "Tablet", strength: "500mg", unit: "tablet", reorderLevel: 100, prescriptionRequired: false },
    { name: "Ibuprofen 400mg", genericName: "Ibuprofen", category: "Pain Relief", dosageForm: "Tablet", strength: "400mg", unit: "tablet", reorderLevel: 80, prescriptionRequired: false },
    { name: "Vitamin C 500mg", genericName: "Ascorbic Acid", category: "Vitamins", dosageForm: "Tablet", strength: "500mg", unit: "tablet", reorderLevel: 60, prescriptionRequired: false },
    { name: "Vitamin D3 1000IU", genericName: "Cholecalciferol", category: "Vitamins", dosageForm: "Capsule", strength: "1000IU", unit: "capsule", reorderLevel: 60, prescriptionRequired: false },
    { name: "Metformin 500mg", genericName: "Metformin", category: "Diabetes", dosageForm: "Tablet", strength: "500mg", unit: "tablet", reorderLevel: 50, prescriptionRequired: true },
    { name: "Glimepiride 2mg", genericName: "Glimepiride", category: "Diabetes", dosageForm: "Tablet", strength: "2mg", unit: "tablet", reorderLevel: 30, prescriptionRequired: true },
    { name: "Atorvastatin 10mg", genericName: "Atorvastatin", category: "Cardiac", dosageForm: "Tablet", strength: "10mg", unit: "tablet", reorderLevel: 40, prescriptionRequired: true },
    { name: "Amlodipine 5mg", genericName: "Amlodipine", category: "Cardiac", dosageForm: "Tablet", strength: "5mg", unit: "tablet", reorderLevel: 40, prescriptionRequired: true },
    { name: "Cetirizine 10mg", genericName: "Cetirizine", category: "Allergy", dosageForm: "Tablet", strength: "10mg", unit: "tablet", reorderLevel: 70, prescriptionRequired: false },
    { name: "Loratadine 10mg", genericName: "Loratadine", category: "Allergy", dosageForm: "Tablet", strength: "10mg", unit: "tablet", reorderLevel: 50, prescriptionRequired: false },
    { name: "Cough Syrup DX", genericName: "Dextromethorphan", category: "Cold & Flu", dosageForm: "Syrup", strength: "100ml", unit: "ml", reorderLevel: 25, prescriptionRequired: false },
    { name: "Vicks Vaporub", genericName: "Menthol Camphor", category: "Cold & Flu", dosageForm: "Ointment", strength: "50g", unit: "g", reorderLevel: 20, prescriptionRequired: false },
    { name: "Omeprazole 20mg", genericName: "Omeprazole", category: "Gastro", dosageForm: "Capsule", strength: "20mg", unit: "capsule", reorderLevel: 60, prescriptionRequired: false },
    { name: "ORS Powder", genericName: "Oral Rehydration Salts", category: "Gastro", dosageForm: "Powder", strength: "21g", unit: "sachet", reorderLevel: 40, prescriptionRequired: false },
    { name: "Band-Aid Strips", genericName: null, category: "Other", dosageForm: "Bandage", strength: null, unit: "strip", reorderLevel: 100, prescriptionRequired: false },
    { name: "Digital Thermometer", genericName: null, category: "Other", dosageForm: "Device", strength: null, unit: "unit", reorderLevel: 10, prescriptionRequired: false },
  ];

  const medicines = [];
  for (const def of medicineDefs) {
    const existing = await prisma.medicine.findFirst({ where: { name: def.name } });
    const medicine =
      existing ??
      (await prisma.medicine.create({
        data: {
          name: def.name,
          genericName: def.genericName ?? undefined,
          categoryId: categories[def.category],
          manufacturer: "Generic Pharma Ltd",
          dosageForm: def.dosageForm,
          strength: def.strength ?? undefined,
          unit: def.unit,
          reorderLevel: def.reorderLevel,
          prescriptionRequired: def.prescriptionRequired,
          barcode: `890${Math.floor(1000000 + Math.random() * 8999999)}`,
        },
      }));
    medicines.push(medicine);
  }

  // ---------------- Batches (varied expiry to populate expiry dashboard) ----------------
  // Pattern per medicine index: expired, critical(<=30d), warning(<=90d), safe(>90d)
  const expiryPatterns = [-10, 15, 60, 200];
  for (let i = 0; i < medicines.length; i++) {
    const medicine = medicines[i];
    const supplier = suppliers[i % suppliers.length];
    const daysOffset = expiryPatterns[i % expiryPatterns.length];

    const existingBatch = await prisma.medicineBatch.findFirst({ where: { medicineId: medicine.id } });
    if (existingBatch) continue;

    const purchasePrice = Number((5 + Math.random() * 40).toFixed(2));
    const sellingPrice = Number((purchasePrice * 1.4).toFixed(2));
    const quantity = 100 + Math.floor(Math.random() * 300);

    await prisma.medicineBatch.create({
      data: {
        medicineId: medicine.id,
        batchNumber: `B${i + 1}-${new Date().getFullYear()}`,
        manufacturingDate: daysFromNow(-400),
        expiryDate: daysFromNow(daysOffset),
        purchasePrice,
        sellingPrice,
        quantity,
        remainingQuantity: quantity,
        supplierId: supplier.id,
      },
    });

    // Add a second, further-out batch for FEFO demonstration on a few medicines.
    if (i % 3 === 0) {
      const qty2 = 80 + Math.floor(Math.random() * 200);
      await prisma.medicineBatch.create({
        data: {
          medicineId: medicine.id,
          batchNumber: `B${i + 1}-B-${new Date().getFullYear()}`,
          manufacturingDate: daysFromNow(-100),
          expiryDate: daysFromNow(daysOffset + 250),
          purchasePrice,
          sellingPrice,
          quantity: qty2,
          remainingQuantity: qty2,
          supplierId: supplier.id,
        },
      });
    }
  }

  // ---------------- Customers ----------------
  const customerDefs = [
    { name: "Rahul Mehta", phone: "+919810000001", email: "rahul.mehta@example.com" },
    { name: "Sanya Kapoor", phone: "+919810000002", email: "sanya.kapoor@example.com" },
    { name: "Vikram Singh", phone: "+919810000003", email: "vikram.singh@example.com" },
    { name: "Neha Sharma", phone: "+919810000004", email: "neha.sharma@example.com" },
    { name: "Cathy Customer", phone: "+911234500005", email: "customer@pharmacy.local", userId: customerUser.id },
  ];
  const customers = [];
  for (const def of customerDefs) {
    const customer = await prisma.customer.upsert({
      where: { phone: def.phone },
      update: {},
      create: def,
    });
    customers.push(customer);
  }

  // ---------------- Purchases (history) ----------------
  const someMeds = medicines.slice(0, 6);
  const existingPurchase = await prisma.purchase.findFirst();
  if (!existingPurchase) {
    const purchase = await prisma.purchase.create({
      data: {
        purchaseNumber: "PO-SEED-0001",
        supplierId: suppliers[0].id,
        subtotal: 5000,
        discount: 100,
        tax: 250,
        total: 5150,
        paymentStatus: "PAID",
        createdById: invManager.id,
        items: {
          create: someMeds.slice(0, 3).map((m, idx) => ({
            medicineId: m.id,
            quantity: 50,
            unitPrice: 20 + idx,
            discount: 0,
            tax: 0,
            total: 50 * (20 + idx),
          })),
        },
      },
    });
    console.log("Seeded purchase:", purchase.purchaseNumber);
  }

  // ---------------- Sales + Refills (demo POS history) ----------------
  const paracetamol = medicines.find((m) => m.name.includes("Paracetamol"))!;
  const metformin = medicines.find((m) => m.name.includes("Metformin"))!;
  const cetirizine = medicines.find((m) => m.name.includes("Cetirizine"))!;

  const batchFor = async (medicineId: string) =>
    prisma.medicineBatch.findFirst({ where: { medicineId }, orderBy: { expiryDate: "asc" } });

  const existingSale = await prisma.sale.findFirst();
  if (!existingSale) {
    for (let i = 0; i < customers.length - 1; i++) {
      const customer = customers[i];
      const med = [paracetamol, metformin, cetirizine][i % 3];
      const batch = await batchFor(med.id);
      if (!batch || batch.remainingQuantity < 30) continue;

      const quantity = 30;
      const dosagePerDay = med.name.includes("Metformin") ? 2 : 1;
      const unitPrice = Number(batch.sellingPrice);
      const total = quantity * unitPrice;

      const sale = await prisma.sale.create({
        data: {
          invoiceNumber: `INV-SEED-${1000 + i}`,
          customerId: customer.id,
          subtotal: total,
          discount: 0,
          tax: 0,
          total,
          paymentMethod: ["CASH", "CARD", "UPI"][i % 3] as any,
          paymentStatus: "PAID",
          cashierId: cashier.id,
          saleDate: daysFromNow(-(5 + i)),
          items: {
            create: [
              {
                medicineId: med.id,
                batchId: batch.id,
                quantity,
                unitPrice,
                discount: 0,
                tax: 0,
                total,
              },
            ],
          },
        },
      });

      await prisma.medicineBatch.update({
        where: { id: batch.id },
        data: { remainingQuantity: { decrement: quantity } },
      });

      await prisma.stockMovement.create({
        data: {
          medicineId: med.id,
          batchId: batch.id,
          type: "SALE",
          quantity: -quantity,
          reference: sale.invoiceNumber,
          userId: cashier.id,
        },
      });

      // Refill record: purchase date is in the past, so estimated refill
      // dates land at various points relative to "today" -- some overdue,
      // some due soon, some upcoming -- to populate the dashboard nicely.
      const purchaseDate = sale.saleDate;
      const { estimatedSupplyDays, estimatedRefillDate } = calculateRefill({
        quantityPurchased: quantity,
        dosagePerDay,
        purchaseDate,
      });

      await prisma.refill.create({
        data: {
          customerId: customer.id,
          medicineId: med.id,
          saleId: sale.id,
          purchaseDate,
          quantityPurchased: quantity,
          dosagePerDay,
          frequencyLabel: dosagePerDay === 1 ? "1 tablet/day" : `${dosagePerDay} tablets/day`,
          estimatedSupplyDays,
          estimatedRefillDate,
          status: "UPCOMING",
          reminderChannels: ["IN_APP", "WHATSAPP"],
        },
      });
    }
  }

  // ---------------- Sample in-app notifications for the seeded customer ----------------
  const cathy = customers.find((c) => c.phone === "+911234500005")!;
  const cathyRefill = await prisma.refill.findFirst({ where: { customerId: cathy.id } });
  const existingNotif = await prisma.notification.findFirst({ where: { customerId: cathy.id } });
  if (!existingNotif) {
    await prisma.notification.createMany({
      data: [
        {
          customerId: cathy.id,
          refillId: cathyRefill?.id,
          type: "REFILL_7_DAYS",
          title: "Refill reminder",
          message: "Your medicine refill is due in 7 days.",
          channel: "IN_APP",
          status: "SENT",
          sentAt: daysFromNow(-3),
        },
        {
          customerId: cathy.id,
          refillId: cathyRefill?.id,
          type: "REFILL_4_DAYS",
          title: "Refill reminder",
          message: "Your medicine refill is due in 4 days.",
          channel: "IN_APP",
          status: "SENT",
          sentAt: daysFromNow(-1),
        },
        {
          customerId: cathy.id,
          type: "SYSTEM",
          title: "Welcome to Pharmacy ERP",
          message: "Your account has been created. You can now track prescriptions and refills here.",
          channel: "IN_APP",
          status: "SENT",
          sentAt: daysFromNow(-10),
        },
      ],
    });
  }

  console.log("Seed complete.");
  console.log("Demo logins (password: Password123!):");
  console.log(" ADMIN:", admin.email);
  console.log(" PHARMACIST:", pharmacist.email);
  console.log(" CASHIER:", cashier.email);
  console.log(" INVENTORY_MANAGER:", invManager.email);
  console.log(" CUSTOMER:", customerUser.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
