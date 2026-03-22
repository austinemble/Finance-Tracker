const prisma = require("../config/prisma");

async function findAll() {
  return prisma.recurringRule.findMany({
    include: { targetCategory: true, targetAccount: true },
    orderBy: { matchString: "asc" },
  });
}

async function findById(id) {
  const rule = await prisma.recurringRule.findUnique({
    where: { id },
    include: { targetCategory: true, targetAccount: true },
  });
  if (!rule) {
    const err = new Error("Recurring rule not found");
    err.status = 404;
    throw err;
  }
  return rule;
}

async function create(data) {
  return prisma.recurringRule.create({
    data,
    include: { targetCategory: true, targetAccount: true },
  });
}

async function update(id, data) {
  await findById(id);
  return prisma.recurringRule.update({
    where: { id },
    data,
    include: { targetCategory: true, targetAccount: true },
  });
}

async function remove(id) {
  await findById(id);
  return prisma.recurringRule.delete({ where: { id } });
}

async function matchTransaction(title, description) {
  const rules = await prisma.recurringRule.findMany({
    include: { targetCategory: true, targetAccount: true },
  });

  const text = `${title} ${description || ""}`.toLowerCase();

  for (const rule of rules) {
    if (text.includes(rule.matchString.toLowerCase())) {
      return {
        categoryId: rule.targetCategoryId,
        accountId: rule.targetAccountId,
        matchedRule: rule,
      };
    }
  }
  return null;
}

module.exports = { findAll, findById, create, update, remove, matchTransaction };
