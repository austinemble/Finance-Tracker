const { Router } = require("express");
const validate = require("../middleware/validate");
const { createAccountSchema, updateAccountSchema } = require("../utils/validators");
const accountService = require("../services/accountService");

const router = Router();

router.get("/", async (req, res) => {
  const { accountType, isActive } = req.query;
  const accounts = await accountService.findAll({
    accountType,
    isActive: isActive !== undefined ? isActive === "true" : undefined,
  });
  res.json(accounts);
});

router.get("/:id", async (req, res) => {
  const account = await accountService.findById(req.params.id);
  res.json(account);
});

router.post("/", validate(createAccountSchema), async (req, res) => {
  const account = await accountService.create(req.body);
  res.status(201).json(account);
});

router.put("/:id", validate(updateAccountSchema), async (req, res) => {
  const account = await accountService.update(req.params.id, req.body);
  res.json(account);
});

router.delete("/:id", async (req, res) => {
  await accountService.remove(req.params.id);
  res.status(204).end();
});

module.exports = router;
