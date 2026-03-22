const { Router } = require("express");
const validate = require("../middleware/validate");
const { createRecurringRuleSchema, updateRecurringRuleSchema } = require("../utils/validators");
const recurringRuleService = require("../services/recurringRuleService");

const router = Router();

router.get("/", async (_req, res) => {
  const rules = await recurringRuleService.findAll();
  res.json(rules);
});

router.get("/:id", async (req, res) => {
  const rule = await recurringRuleService.findById(req.params.id);
  res.json(rule);
});

router.post("/", validate(createRecurringRuleSchema), async (req, res) => {
  const rule = await recurringRuleService.create(req.body);
  res.status(201).json(rule);
});

router.put("/:id", validate(updateRecurringRuleSchema), async (req, res) => {
  const rule = await recurringRuleService.update(req.params.id, req.body);
  res.json(rule);
});

router.delete("/:id", async (req, res) => {
  await recurringRuleService.remove(req.params.id);
  res.status(204).end();
});

module.exports = router;
