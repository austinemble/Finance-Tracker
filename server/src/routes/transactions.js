const { Router } = require("express");
const validate = require("../middleware/validate");
const { createTransactionSchema, updateTransactionSchema } = require("../utils/validators");
const transactionService = require("../services/transactionService");

const router = Router();

router.get("/", async (req, res) => {
  const { accountId, categoryId, from, to, page, limit } = req.query;
  const result = await transactionService.findAll({
    accountId,
    categoryId,
    from,
    to,
    page: page ? parseInt(page) : undefined,
    limit: limit ? parseInt(limit) : undefined,
  });
  res.json(result);
});

router.get("/:id", async (req, res) => {
  const transaction = await transactionService.findById(req.params.id);
  res.json(transaction);
});

router.post("/", validate(createTransactionSchema), async (req, res) => {
  const transaction = await transactionService.create(req.body);
  res.status(201).json(transaction);
});

router.put("/:id", validate(updateTransactionSchema), async (req, res) => {
  const transaction = await transactionService.update(req.params.id, req.body);
  res.json(transaction);
});

router.delete("/:id", async (req, res) => {
  await transactionService.remove(req.params.id);
  res.status(204).end();
});

module.exports = router;
