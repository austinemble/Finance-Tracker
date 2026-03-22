const { Router } = require("express");
const validate = require("../middleware/validate");
const { createCategorySchema, updateCategorySchema } = require("../utils/validators");
const categoryService = require("../services/categoryService");

const router = Router();

router.get("/", async (_req, res) => {
  const categories = await categoryService.findAll();
  res.json(categories);
});

router.get("/tree", async (_req, res) => {
  const tree = await categoryService.findTree();
  res.json(tree);
});

router.get("/:id", async (req, res) => {
  const category = await categoryService.findById(req.params.id);
  res.json(category);
});

router.post("/", validate(createCategorySchema), async (req, res) => {
  const category = await categoryService.create(req.body);
  res.status(201).json(category);
});

router.put("/:id", validate(updateCategorySchema), async (req, res) => {
  const category = await categoryService.update(req.params.id, req.body);
  res.json(category);
});

router.delete("/:id", async (req, res) => {
  await categoryService.remove(req.params.id);
  res.status(204).end();
});

module.exports = router;
