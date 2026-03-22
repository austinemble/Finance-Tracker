const { Router } = require("express");
const validate = require("../middleware/validate");
const { createGoalSchema, updateGoalSchema } = require("../utils/validators");
const goalService = require("../services/goalService");

const router = Router();

router.get("/", async (_req, res) => {
  const goals = await goalService.findAll();
  res.json(goals);
});

router.get("/:id", async (req, res) => {
  const goal = await goalService.findById(req.params.id);
  res.json(goal);
});

router.post("/", validate(createGoalSchema), async (req, res) => {
  const goal = await goalService.create(req.body);
  res.status(201).json(goal);
});

router.put("/:id", validate(updateGoalSchema), async (req, res) => {
  const goal = await goalService.update(req.params.id, req.body);
  res.json(goal);
});

router.delete("/:id", async (req, res) => {
  await goalService.remove(req.params.id);
  res.status(204).end();
});

module.exports = router;
