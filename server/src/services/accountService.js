const prisma = require("../config/prisma");

async function findAll({ accountType, isActive } = {}) {
  const where = {};
  if (accountType) where.accountType = accountType;
  if (isActive !== undefined) where.isActive = isActive;

  return prisma.account.findMany({
    where,
    include: { loanDetails: true, creditDetails: true },
    orderBy: { createdAt: "desc" },
  });
}

async function findById(id) {
  const account = await prisma.account.findUnique({
    where: { id },
    include: { loanDetails: true, creditDetails: true },
  });
  if (!account) {
    const err = new Error("Account not found");
    err.status = 404;
    throw err;
  }
  return account;
}

async function create(data) {
  const { loanDetails, creditDetails, ...accountData } = data;

  return prisma.$transaction(async (tx) => {
    const account = await tx.account.create({ data: accountData });

    if (accountData.accountType === "LOAN" && loanDetails) {
      await tx.loanAccount.create({
        data: { ...loanDetails, accountId: account.id },
      });
    }

    if (accountData.accountType === "CREDIT" && creditDetails) {
      await tx.creditCard.create({
        data: { ...creditDetails, accountId: account.id },
      });
    }

    return tx.account.findUnique({
      where: { id: account.id },
      include: { loanDetails: true, creditDetails: true },
    });
  });
}

async function update(id, data) {
  const { loanDetails, creditDetails, ...accountData } = data;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.account.findUnique({
      where: { id },
      include: { loanDetails: true, creditDetails: true },
    });
    if (!existing) {
      const err = new Error("Account not found");
      err.status = 404;
      throw err;
    }

    await tx.account.update({ where: { id }, data: accountData });

    if (loanDetails && existing.accountType === "LOAN") {
      if (existing.loanDetails) {
        await tx.loanAccount.update({
          where: { accountId: id },
          data: loanDetails,
        });
      } else {
        await tx.loanAccount.create({
          data: { ...loanDetails, accountId: id },
        });
      }
    }

    if (creditDetails && existing.accountType === "CREDIT") {
      if (existing.creditDetails) {
        await tx.creditCard.update({
          where: { accountId: id },
          data: creditDetails,
        });
      } else {
        await tx.creditCard.create({
          data: { ...creditDetails, accountId: id },
        });
      }
    }

    return tx.account.findUnique({
      where: { id },
      include: { loanDetails: true, creditDetails: true },
    });
  });
}

async function remove(id) {
  await findById(id);
  return prisma.account.delete({ where: { id } });
}

module.exports = { findAll, findById, create, update, remove };
