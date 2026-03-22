const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const savingsAccount = await prisma.account.create({
    data: {
      code: "SAV-001",
      ifsc: "SBIN0001234",
      bankName: "State Bank of India",
      isActive: true,
      currentBalance: 50000,
      startingBalance: 10000,
      accountType: "SAVINGS",
    },
  });

  const loanAccount = await prisma.account.create({
    data: {
      code: "LOAN-001",
      ifsc: "HDFC0005678",
      bankName: "HDFC Bank",
      isActive: true,
      currentBalance: -200000,
      startingBalance: -500000,
      accountType: "LOAN",
      loanDetails: {
        create: {
          totalLoanAmount: 500000,
          tenureMonths: 60,
          interestRate: 8.5,
          pendingPrincipal: 200000,
          pendingInterest: 45000,
        },
      },
    },
  });

  const creditAccount = await prisma.account.create({
    data: {
      code: "CC-001",
      bankName: "ICICI Bank",
      isActive: true,
      currentBalance: -15000,
      startingBalance: 0,
      accountType: "CREDIT",
      creditDetails: {
        create: {
          cardNumber: "XXXX-XXXX-XXXX-4321",
          totalLimit: 200000,
          totalPending: 15000,
        },
      },
    },
  });

  const foodCategory = await prisma.category.create({
    data: { name: "Food & Dining", icon: "utensils" },
  });
  await prisma.category.create({
    data: { name: "Restaurants", icon: "store", parentCategoryId: foodCategory.id },
  });
  await prisma.category.create({
    data: { name: "Groceries", icon: "shopping-cart", parentCategoryId: foodCategory.id },
  });

  const transportCategory = await prisma.category.create({
    data: { name: "Transportation", icon: "car" },
  });
  const entertainmentCategory = await prisma.category.create({
    data: { name: "Entertainment", icon: "film" },
  });
  const utilitiesCategory = await prisma.category.create({
    data: { name: "Utilities & Bills", icon: "zap" },
  });
  const incomeCategory = await prisma.category.create({
    data: { name: "Income", icon: "dollar-sign" },
  });

  await prisma.goal.create({
    data: {
      goalName: "Emergency Fund",
      targetAmount: 300000,
      currentAmount: 50000,
      deadlineDate: new Date("2026-12-31"),
    },
  });
  await prisma.goal.create({
    data: {
      goalName: "Vacation Fund",
      targetAmount: 100000,
      currentAmount: 20000,
      deadlineDate: new Date("2026-06-30"),
    },
  });

  await prisma.recurringRule.create({
    data: {
      matchString: "Netflix",
      targetCategoryId: entertainmentCategory.id,
      targetAccountId: creditAccount.id,
    },
  });
  await prisma.recurringRule.create({
    data: {
      matchString: "Salary",
      targetCategoryId: incomeCategory.id,
      targetAccountId: savingsAccount.id,
    },
  });
  await prisma.recurringRule.create({
    data: {
      matchString: "Electricity",
      targetCategoryId: utilitiesCategory.id,
    },
  });

  await prisma.transaction.createMany({
    data: [
      {
        title: "Monthly Salary",
        description: "Salary credit for March",
        amount: 75000,
        transactionDate: new Date("2026-03-01"),
        isRequired: true,
        accountId: savingsAccount.id,
        categoryId: incomeCategory.id,
      },
      {
        title: "Netflix Subscription",
        description: "Monthly streaming",
        amount: -649,
        transactionDate: new Date("2026-03-05"),
        isRequired: false,
        accountId: creditAccount.id,
        categoryId: entertainmentCategory.id,
      },
      {
        title: "Uber Ride",
        description: "Office commute",
        amount: -350,
        transactionDate: new Date("2026-03-10"),
        isRequired: false,
        accountId: savingsAccount.id,
        categoryId: transportCategory.id,
      },
      {
        title: "Electricity Bill",
        description: "March electricity",
        amount: -2500,
        transactionDate: new Date("2026-03-15"),
        isRequired: true,
        accountId: savingsAccount.id,
        categoryId: utilitiesCategory.id,
      },
    ],
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
