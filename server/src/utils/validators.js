const { z } = require("zod");

const AccountType = z.enum(["LOAN", "CREDIT", "SAVINGS"]);

const loanDetailsSchema = z.object({
  totalLoanAmount: z.number().positive(),
  tenureMonths: z.number().int().positive(),
  interestRate: z.number().min(0).max(100),
  pendingPrincipal: z.number().min(0),
  pendingInterest: z.number().min(0),
});

const creditDetailsSchema = z.object({
  cardNumber: z.string().min(4).max(20),
  totalLimit: z.number().positive(),
  totalPending: z.number().min(0).optional().default(0),
});

const createAccountSchema = z
  .object({
    code: z.string().min(1).max(50),
    ifsc: z.string().optional().nullable(),
    bankName: z.string().min(1),
    isActive: z.boolean().optional().default(true),
    currentBalance: z.number().default(0),
    startingBalance: z.number().default(0),
    accountType: AccountType,
    loanDetails: loanDetailsSchema.optional().nullable(),
    creditDetails: creditDetailsSchema.optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.accountType === "LOAN") return !!data.loanDetails;
      return true;
    },
    { message: "loanDetails is required for LOAN accounts", path: ["loanDetails"] }
  )
  .refine(
    (data) => {
      if (data.accountType === "CREDIT") return !!data.creditDetails;
      return true;
    },
    { message: "creditDetails is required for CREDIT accounts", path: ["creditDetails"] }
  );

const updateAccountSchema = z
  .object({
    code: z.string().min(1).max(50).optional(),
    ifsc: z.string().optional().nullable(),
    bankName: z.string().min(1).optional(),
    isActive: z.boolean().optional(),
    currentBalance: z.number().optional(),
    startingBalance: z.number().optional(),
    accountType: AccountType.optional(),
    loanDetails: loanDetailsSchema.optional().nullable(),
    creditDetails: creditDetailsSchema.optional().nullable(),
  });

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  icon: z.string().optional().nullable(),
  parentCategoryId: z.string().uuid().optional().nullable(),
});

const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  icon: z.string().optional().nullable(),
  parentCategoryId: z.string().uuid().optional().nullable(),
});

const createGoalSchema = z.object({
  goalName: z.string().min(1),
  targetAmount: z.number().positive(),
  currentAmount: z.number().min(0).optional().default(0),
  deadlineDate: z.string().datetime({ offset: true }).or(z.string().pipe(z.coerce.date())),
});

const updateGoalSchema = z.object({
  goalName: z.string().min(1).optional(),
  targetAmount: z.number().positive().optional(),
  currentAmount: z.number().min(0).optional(),
  deadlineDate: z.string().datetime({ offset: true }).or(z.string().pipe(z.coerce.date())).optional(),
});

const createTransactionSchema = z.object({
  transactionDate: z.string().datetime({ offset: true }).or(z.string().pipe(z.coerce.date())),
  title: z.string().min(1),
  description: z.string().optional().nullable(),
  amount: z.number(),
  isRequired: z.boolean().optional().default(false),
  attachmentUrl: z.string().url().optional().nullable(),
  accountId: z.string().uuid(),
  categoryId: z.string().uuid().optional().nullable(),
});

const updateTransactionSchema = z.object({
  transactionDate: z.string().datetime({ offset: true }).or(z.string().pipe(z.coerce.date())).optional(),
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  amount: z.number().optional(),
  isRequired: z.boolean().optional(),
  attachmentUrl: z.string().url().optional().nullable(),
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional().nullable(),
});

const createRecurringRuleSchema = z.object({
  matchString: z.string().min(1),
  targetCategoryId: z.string().uuid().optional().nullable(),
  targetAccountId: z.string().uuid().optional().nullable(),
});

const updateRecurringRuleSchema = z.object({
  matchString: z.string().min(1).optional(),
  targetCategoryId: z.string().uuid().optional().nullable(),
  targetAccountId: z.string().uuid().optional().nullable(),
});

module.exports = {
  createAccountSchema,
  updateAccountSchema,
  createCategorySchema,
  updateCategorySchema,
  createGoalSchema,
  updateGoalSchema,
  createTransactionSchema,
  updateTransactionSchema,
  createRecurringRuleSchema,
  updateRecurringRuleSchema,
};
