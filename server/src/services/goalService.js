const prisma = require("../config/prisma");

async function findAll() {
  return prisma.goal.findMany({ orderBy: { deadlineDate: "asc" } });
}

async function findById(id) {
  const goal = await prisma.goal.findUnique({ where: { id } });
  if (!goal) {
    const err = new Error("Goal not found");
    err.status = 404;
    throw err;
  }
  return goal;
}

async function create(data) {
  return prisma.goal.create({
    data: {
      ...data,
      deadlineDate: new Date(data.deadlineDate),
    },
  });
}

async function update(id, data) {
  await findById(id);
  return prisma.goal.update({
    where: { id },
    data: {
      ...data,
      ...(data.deadlineDate && { deadlineDate: new Date(data.deadlineDate) }),
    },
  });
}

async function remove(id) {
  await findById(id);
  return prisma.goal.delete({ where: { id } });
}

module.exports = { findAll, findById, create, update, remove };
