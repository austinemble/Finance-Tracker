const prisma = require("../config/prisma");

async function findAll() {
  return prisma.category.findMany({
    include: { children: true, parent: true },
    orderBy: { name: "asc" },
  });
}

async function findTree() {
  const all = await prisma.category.findMany({
    include: { children: { include: { children: true } } },
    where: { parentCategoryId: null },
    orderBy: { name: "asc" },
  });
  return all;
}

async function findById(id) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { children: true, parent: true },
  });
  if (!category) {
    const err = new Error("Category not found");
    err.status = 404;
    throw err;
  }
  return category;
}

async function create(data) {
  if (data.parentCategoryId) {
    const parent = await prisma.category.findUnique({
      where: { id: data.parentCategoryId },
    });
    if (!parent) {
      const err = new Error("Parent category not found");
      err.status = 400;
      throw err;
    }
  }
  return prisma.category.create({ data });
}

async function update(id, data) {
  await findById(id);
  if (data.parentCategoryId === id) {
    const err = new Error("A category cannot be its own parent");
    err.status = 400;
    throw err;
  }
  return prisma.category.update({ where: { id }, data });
}

async function remove(id) {
  await findById(id);
  return prisma.category.delete({ where: { id } });
}

module.exports = { findAll, findTree, findById, create, update, remove };
