const prisma = require("../config/prisma");

async function findAll({ accountId, categoryId, from, to, page = 1, limit = 50 } = {}) {
  const where = {};
  if (accountId) where.accountId = accountId;
  if (categoryId) where.categoryId = categoryId;
  if (from || to) {
    where.transactionDate = {};
    if (from) where.transactionDate.gte = new Date(from);
    if (to) where.transactionDate.lte = new Date(to);
  }

  const [data, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { account: true, category: true },
      orderBy: { transactionDate: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function findById(id) {
  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: { account: true, category: true },
  });
  if (!transaction) {
    const err = new Error("Transaction not found");
    err.status = 404;
    throw err;
  }
  return transaction;
}

async function create(data) {
  return prisma.transaction.create({
    data: {
      ...data,
      transactionDate: new Date(data.transactionDate),
    },
    include: { account: true, category: true },
  });
}

async function update(id, data) {
  await findById(id);
  return prisma.transaction.update({
    where: { id },
    data: {
      ...data,
      ...(data.transactionDate && { transactionDate: new Date(data.transactionDate) }),
    },
    include: { account: true, category: true },
  });
}

async function remove(id) {
  await findById(id);
  return prisma.transaction.delete({ where: { id } });
}

module.exports = { findAll, findById, create, update, remove };
